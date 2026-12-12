import axios from "axios";
import { env } from "../config/env.js";
import { mapForecast } from "./forecast.mapper.js";
import NotFoundError from "../utils/NotFoundError.js";
import BadGatewayError from "../utils/BadGatewayError.js";
import { createCache } from "./cache.service.js";

const MINUTE = 60_000;
const MAX_AGE = 10 * MINUTE;

// Keep a forecast for 10 minutes, but never past the city's next full hour,
// because the hourly list starts at the current hour.
function forecastTtl({ location }) {
  const minute = Number(location.localTime.split(":")[1]);
  const untilNextHour = (60 - minute) * MINUTE - (Date.now() % MINUTE);
  return Math.min(MAX_AGE, untilNextHour);
}

const forecastCache = createCache({ ttlFor: forecastTtl });

// Log the provider failure (full detail stays on the server) and throw an AppError for the client.
function toProviderError(err, city) {
  console.error("Weather provider error:", err.message);

  if (axios.isAxiosError(err) && err.response?.status === 400) {
    throw new NotFoundError(`City '${city}' not found`);
  }
  throw new BadGatewayError("Weather provider is unavailable");
}

async function fetchForecast(city) {
  const { data } = await axios
    .get(env.WEATHER_API_URL, {
      params: { key: env.WEATHER_API_KEY, q: city, days: 7, aqi: "yes" },
      timeout: 8000,
    })
    .catch((err) => toProviderError(err, city));

  return mapForecast(data);
}

export function getForecast(city) {
  const key = city.trim().replace(/\s+/g, " ").toLowerCase();
  return forecastCache.get(key, () => fetchForecast(city));
}
