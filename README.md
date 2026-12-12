# Assignment 1: Weather App (Frontend, React + Vite)

**Assessment completed: Tech Assessment #1 (Frontend)**

## Run
```bash
npm install
npm run dev      # http://localhost:5173
```

## What I built
- Location input: city, town, zip/postal code, landmark, or GPS `lat, lon`
- "My location" button (browser Geolocation)
- Current weather: temperature, feels-like, humidity, wind, precipitation, pressure, sunrise/sunset
- 5-day forecast grid with icons, high/low, rain chance, UV
- Celsius/Fahrenheit toggle
- Error handling: empty input, location not found, invalid GPS range, permission denied, network/API failure
- Responsive design: CSS Grid + Flexbox, `auto-fit/minmax`, media queries (5 -> 3 -> 2 columns), viewport meta tag
- Live APIs (no key needed): Open-Meteo (weather + geocoding), OpenStreetMap Nominatim (landmarks, postal codes, reverse geocoding)
- Footer with my name and PM Accelerator info (edit `MY_NAME` / `PMA_INFO` in `src/App.jsx`)
