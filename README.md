# FishWeather

[![CI](https://github.com/CertaCode/weatherApp-react/actions/workflows/ci.yml/badge.svg)](https://github.com/CertaCode/weatherApp-react/actions/workflows/ci.yml)

A weather app that shows current conditions, today's summary, an hourly strip and a multi-day forecast for any city you search. All times are shown in the city's own local time.

<!-- Screenshot: add one at docs/screenshot.png and uncomment the line below -->
<!-- ![FishWeather Today page](docs/screenshot.png) -->

## Stack

- **Frontend** (`frontend/`): React 19 + Vite, plain JSX and CSS, axios
- **Server** (`server/`): Express 5 API that proxies [WeatherAPI.com](https://www.weatherapi.com/), so the API key never reaches the browser. Uses helmet, CORS, rate limiting (60 req/min) and input validation. Tests with Vitest.

```
Browser ──/api──▶ Vite dev proxy ──▶ Express (validate → controller → service → mapper) ──▶ WeatherAPI.com
```

The server maps the provider's raw response into the app's own shape (`{ location, current, today, hours, days }`), so the frontend never depends on WeatherAPI's field names.

## Getting started

Requirements: Node.js 22.12 or newer (see `.nvmrc`; `nvm use` picks it up) and a free [WeatherAPI.com](https://www.weatherapi.com/signup.aspx) key.

```bash
# 1. Server
cd server
npm install
cp .env.example .env      # then put your key in WEATHER_API_KEY
npm run dev               # http://localhost:3000

# 2. Frontend (second terminal)
cd frontend
npm install
npm run dev               # http://localhost:5173
```

### Environment variables (`server/.env`)

| Variable | Required | Default |
|---|---|---|
| `WEATHER_API_KEY` | yes | |
| `WEATHER_API_URL` | yes | (see `.env.example`) |
| `PORT` | no | `3000` |
| `CLIENT_ORIGIN` | no | `http://localhost:5173` |

## Scripts

| Where | Command | What |
|---|---|---|
| `frontend/` | `npm run dev` | Vite dev server |
| `frontend/` | `npm run dev:server` | Start the API from the frontend folder |
| `frontend/` | `npm run lint` | ESLint |
| `frontend/` | `npm run build` | Production build to `frontend/dist` |
| `server/` | `npm run dev` | API with auto-reload |
| `server/` | `npm start` | API without reload |
| `server/` | `npm test` | Vitest |

## API

| Endpoint | Description |
|---|---|
| `GET /health` | Health check |
| `GET /api/weather/forecast?city=Hamburg` | Current conditions, today, hourly and daily forecast for a city |

Errors come back as `{ "error": "message" }` (400 invalid input, 404 city not found, 502 provider unavailable).
