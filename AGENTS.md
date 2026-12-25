# weatherApp-react (FishWeather)

Weather and forecast app for one city. Read `CLAUDE.md` for commands and architecture.

## Index
| File or folder | What it is |
|---|---|
| `weatherApp-react.md` | Graph hub: links to this project's notes |
| `CLAUDE.md` | Commands, architecture, conventions |
| `README.md` | Overview, setup, API endpoints |
| `CONTEXT.md` | Meaning of the app's terms, such as city-local time |
| `frontend/` | React and Vite client; code in `frontend/src/` |
| `server/` | Express API for WeatherAPI.com; code in `server/src/`, tests in `server/test/` |
| `docs/` | Agent notes (issue tracker, labels, domain docs) |
| `skills-lock.json` | Record of installed agent skills |

## Rules
- Never open or print `server/.env`: it holds an API key.
- Open only the entry you need.
- When you add, move or delete a top-level file or folder here, update this index.
