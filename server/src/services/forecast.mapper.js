import { getAirQuality } from "../utils/airQuality.js";
import { getConditionIcon } from "../utils/conditionIcon.js";

// All provider timestamps are city-local strings ("2026-11-23 14:05"). They are
// parsed and compared as strings, never through the browser's or server's timezone.

const WEEKDAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

const HOURLY_WINDOW = 24;
const NIGHT_START_HOUR = 18;
const NIGHT_END = "06:00";
// Adds a leading zero. Before: 6 -> After: "06"
const pad = (n) => String(n).padStart(2, "0");

// Splits a date string into numbers and finds the day of the week (0 = Sunday).
// Before: "2026-11-23"
// After:  { year: 2026, month: 11, day: 23, weekday: 1 }
function parseDate(dateStr) {
  const [year, month, day] = dateStr.split("-").map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return { year, month, day, weekday };
}

// Returns the following day, also across month and year ends.
// Before: "2026-11-30"
// After:  "2026-12-01"
function nextDate(dateStr) {
  const { year, month, day } = parseDate(dateStr);
  return new Date(Date.UTC(year, month - 1, day + 1)).toISOString().slice(0, 10);
}

// Before: "2026-11-23"  ->  After: "MON"
const dayLabel = (dateStr) => WEEKDAYS[parseDate(dateStr).weekday];

// Day/month.  Before: "2026-11-03"  ->  After: "03/11"
const shortDate = (dateStr) => {
  const { month, day } = parseDate(dateStr);
  return `${pad(day)}/${pad(month)}`;
};

// Before: "2026-11-23"  ->  After: "MON, NOV 23"
const longDate = (dateStr) => {
  const { month, day } = parseDate(dateStr);
  return `${dayLabel(dateStr)}, ${MONTHS[month - 1]} ${day}`;
};

// Keeps the text and swaps the provider's code for the app's icon key.
// Before: ({ text: "Partly cloudy", code: 1003 }, 1)
// After:  { text: "Partly cloudy", icon: "partly-cloudy" }
function toCondition(condition, isDay) {
  return { text: condition.text, icon: getConditionIcon(condition.code, isDay) };
}

// The condition that occurs in most of the given hours (earliest wins a tie).
// Before: [ { condition: { text: "Cloudy", code: 1006 }, is_day: 0, ... },
//           { condition: { text: "Clear",  code: 1000 }, is_day: 0, ... },
//           { condition: { text: "Cloudy", code: 1006 }, is_day: 0, ... } ]
// After:  { text: "Cloudy", icon: "cloudy-night" }   (null if the list is empty)
function dominantCondition(hours) {
  if (hours.length === 0) return null;
  const counts = new Map();
  for (const h of hours) counts.set(h.condition.code, (counts.get(h.condition.code) ?? 0) + 1);
  const topCode = [...counts.entries()].reduce((best, entry) => (entry[1] > best[1] ? entry : best))[0];
  const hour = hours.find((h) => h.condition.code === topCode);
  return toCondition(hour.condition, hour.is_day);
}

// Summarizes the coming night: from 18:00 (or now, if later) until 06:00.
// Before: hours = [ { time: "2026-11-23 18:00", temp_c: 4.6, condition: {...}, is_day: 0 }, ... ]
// localtime = "2026-11-23 14:05"
// After:  { condition: { text: "Cloudy", icon: "cloudy-night" }, lo: 2 }   (null if no hours match)
function mapTonight(hours, localtime) {
  const [date, time] = localtime.split(" ");
  const nowHour = Number(time.slice(0, 2));

  // Before 06:00 it is still last night: the rest of it runs until 06:00 today.
  const start = nowHour < 6 ? `${date} ${pad(nowHour)}:00` : `${date} ${pad(Math.max(nowHour, NIGHT_START_HOUR))}:00`;
  const end = `${nowHour < 6 ? date : nextDate(date)} ${NIGHT_END}`;

  const window = hours.filter((h) => h.time >= start && h.time <= end);
  if (window.length === 0) return null;

  return {
    condition: dominantCondition(window),
    lo: Math.round(Math.min(...window.map((h) => h.temp_c))),
  };
}

/**
 Map WeatherAPI's forecast response to the app's own shape.
 "Now" is the city's own clock (location.localtime), so this is a pure function.
 * Before (provider response, shortened):
 * {
 *   location: { name: "Hamburg", country: "Germany", localtime: "2026-11-23 14:05" },
 *   current:  { temp_c: 6.4, feelslike_c: 3.2, humidity: 81, wind_dir: "SW",
 *               wind_kph: 15.1, gust_kph: 24.8, condition: {...}, is_day: 1, air_quality: {...} },
 *   forecast: { forecastday: [ { date: "2026-11-23", day: {...}, hour: [ ...24 hours ] }, ... ] }
 * }
 *
 * After (app shape):
 * {
 *   location: { city: "Hamburg", country: "Germany", localTime: "14:05" },
 *   current:  { condition: { text, icon }, temperature: 6, realFeel: 3, humidity: 81,
 *               wind: "SW 15 km/h", windGust: "24.8 km/h", airQuality: ... },
 *   today:    { dateLabel: "MON, NOV 23", condition: { text, icon }, hi: 8, tonight: { condition, lo } },
 *   hours:    [ { time: "14:00", condition: { text, icon }, temperature: 6, humidity: 81, realFeel: 3,
 *                 wind: "SW 15 km/h", windGust: "24.8 km/h", dewPoint: 3, visibility: 10, cloudCover: 75 },
 *               ... up to 24 ],
 *   days:     [ { day: "MON", date: "23/11", hi: 8, lo: 2, dayCondition, nightCondition, humidity: 83 }, ... ]
 * }
 */
export function mapForecast(data) {
  const { location, current } = data;
  const forecastDays = data.forecast.forecastday;
  const allHours = forecastDays.flatMap((d) => d.hour);
  const [nowDate, rawTime] = location.localtime.split(" ");
  const nowTime = rawTime.padStart(5, "0"); // the provider can send "9:55"
  const currentHourStart = `${nowDate} ${nowTime.slice(0, 2)}:00`;
  const today = forecastDays[0];

  return {
    location: {
      city: location.name,
      country: location.country,
      localTime: nowTime,
    },
    current: {
      condition: toCondition(current.condition, current.is_day),
      temperature: Math.round(current.temp_c),
      realFeel: Math.round(current.feelslike_c),
      humidity: current.humidity,
      wind: `${current.wind_dir} ${Math.round(current.wind_kph)} km/h`,
      windGust: `${current.gust_kph} km/h`,
      airQuality: getAirQuality(current.air_quality?.["us-epa-index"]),
    },
    today: {
      dateLabel: longDate(today.date),
      condition: toCondition(today.day.condition, 1),
      hi: Math.round(today.day.maxtemp_c),
      tonight: mapTonight(allHours, `${nowDate} ${nowTime}`),
    },
    hours: allHours
      .filter((h) => h.time >= currentHourStart)
      .slice(0, HOURLY_WINDOW)
      .map((h) => ({
        time: h.time.slice(11, 16),
        condition: toCondition(h.condition, h.is_day),
        temperature: Math.round(h.temp_c),
        humidity: h.humidity,
        realFeel: Math.round(h.feelslike_c),
        wind: `${h.wind_dir} ${Math.round(h.wind_kph)} km/h`,
        windGust: `${h.gust_kph} km/h`,
        dewPoint: Math.round(h.dewpoint_c),
        visibility: h.vis_km,
        cloudCover: h.cloud,
      })),
    days: forecastDays.map((d) => ({
      day: dayLabel(d.date),
      date: shortDate(d.date),
      hi: Math.round(d.day.maxtemp_c),
      lo: Math.round(d.day.mintemp_c),
      dayCondition: toCondition(d.day.condition, 1),
      nightCondition: dominantCondition(d.hour.filter((h) => Number(h.time.slice(11, 13)) >= NIGHT_START_HOUR)),
      humidity: d.day.avghumidity,
    })),
  };
}
