# Assignment 2: Weather App (Backend, Node.js + Express + SQLite)

**Assessment completed: Tech Assessment #2 (Backend)**

## Run
```bash
npm install        # package.json is the requirements file
npm start          # http://localhost:3000  (simple demo UI included)
npm test           # offline validation tests
```

## Features
| Requirement | Implementation |
|---|---|
| CREATE | `POST /api/searches` {location, start_date, end_date, notes}: validates dates + location, pulls daily temps from Open-Meteo, stores in SQLite |
| READ | `GET /api/searches[?q=]`, `GET /api/searches/:id` |
| UPDATE | `PUT /api/searches/:id`: change location / dates / notes; re-validated, weather re-fetched |
| DELETE | `DELETE /api/searches/:id` (cascades to daily rows) |
| Validation | YYYY-MM-DD, real calendar date, end >= start, max 31 days, <= 15 days ahead, location must geocode (fuzzy), GPS range |
| Location input | city, town, zip/postal code, landmark, `lat, lon` |
| API integration | Google Maps embed link + YouTube search link per location; OpenStreetMap Nominatim fallback geocoder |
| Export | `GET /api/export.json|csv|xml|md|pdf` |
| Live weather | `GET /api/current?location=...` (current + 5-day) |
| Errors | JSON `{error}` with 400 / 404 / 502 status codes |

Edit "YOUR NAME" and the PM Accelerator description in `public/index.html`.
