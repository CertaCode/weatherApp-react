import PropTypes from "prop-types";
import HourlyItem from "../features/weather/HourlyItem";
import useForecast from "../hooks/useForecast";
import { CITY } from "../config";
import "./HourlyPage.css";

const toDetails = (hour) => [
  { label: "Wind", value: hour.wind },
  { label: "Wind Gusts", value: hour.windGust },
  { label: "Humidity", value: `${hour.humidity}%` },
  { label: "Dew Point", value: `${hour.dewPoint}°C` },
  { label: "Visibility", value: `${hour.visibility} km` },
  { label: "Cloud Cover", value: `${hour.cloudCover}%` },
];

export default function HourlyPage({ cityName }) {
  const { data, error, loading } = useForecast(cityName || CITY);

  if (loading) return <main><p>Loading...</p></main>;
  if (error) return <main><p role="alert">{error}</p></main>;

  return (
    <main className="hourly-page">
      {data.hours.map((hour, index) => (
        <HourlyItem
          key={hour.time}
          data={{ ...hour, details: toDetails(hour) }}
          defaultOpen={index < 2}
        />
      ))}
    </main>
  );
}

HourlyPage.propTypes = {
  cityName: PropTypes.string.isRequired,
};
