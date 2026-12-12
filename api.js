// Live data from free, key-less APIs:
//  - Open-Meteo (weather + geocoding)
//  - OpenStreetMap Nominatim (landmarks, postal codes, reverse geocoding)
const FORECAST = 'https://api.open-meteo.com/v1/forecast';
const GEO = 'https://geocoding-api.open-meteo.com/v1/search';
const NOMINATIM = 'https://nominatim.openstreetmap.org';

export const WMO = {
  0: ['Clear sky', '☀️'], 1: ['Mainly clear', '🌤️'], 2: ['Partly cloudy', '⛅'], 3: ['Overcast', '☁️'],
  45: ['Fog', '🌫️'], 48: ['Rime fog', '🌫️'],
  51: ['Light drizzle', '🌦️'], 53: ['Drizzle', '🌦️'], 55: ['Heavy drizzle', '🌧️'],
  61: ['Light rain', '🌧️'], 63: ['Rain', '🌧️'], 65: ['Heavy rain', '🌧️'],
  71: ['Light snow', '🌨️'], 73: ['Snow', '🌨️'], 75: ['Heavy snow', '❄️'],
  80: ['Rain showers', '🌦️'], 81: ['Rain showers', '🌧️'], 82: ['Violent showers', '⛈️'],
  95: ['Thunderstorm', '⛈️'], 96: ['Thunderstorm + hail', '⛈️'], 99: ['Severe thunderstorm', '⛈️'],
};
export const describe = (code) => WMO[code] || ['Unknown', '❓'];

async function getJson(url) {
  let res;
  try { res = await fetch(url); }
  catch { throw new Error('Network error: could not reach the weather service. Check your connection.'); }
  if (!res.ok) throw new Error(`Weather service error (${res.status}). Please try again later.`);
  return res.json();
}

// Accepts: "26.85, 80.95" (GPS), postal code, city/town, landmark.
export async function resolveLocation(input) {
  const q = input.trim();
  if (!q) throw new Error('Please enter a location.');

  const gps = q.match(/^(-?\d+(\.\d+)?)\s*[, ]\s*(-?\d+(\.\d+)?)$/);
  if (gps) {
    const lat = parseFloat(gps[1]), lon = parseFloat(gps[3]);
    if (lat < -90 || lat > 90 || lon < -180 || lon > 180)
      throw new Error('GPS coordinates out of range (lat -90..90, lon -180..180).');
    return { lat, lon, name: await reverseName(lat, lon) };
  }

  const g = await getJson(`${GEO}?name=${encodeURIComponent(q)}&count=1&language=en&format=json`);
  if (g.results?.length) {
    const r = g.results[0];
    return { lat: r.latitude, lon: r.longitude, name: [r.name, r.admin1, r.country].filter(Boolean).join(', ') };
  }
  // Fallback for landmarks / postal codes
  const n = await getJson(`${NOMINATIM}/search?format=json&limit=1&q=${encodeURIComponent(q)}`);
  if (n.length) return { lat: +n[0].lat, lon: +n[0].lon, name: n[0].display_name };
  throw new Error(`Location "${q}" was not found. Try a city, postal code, landmark or "lat, lon".`);
}

async function reverseName(lat, lon) {
  try {
    const r = await getJson(`${NOMINATIM}/reverse?format=json&lat=${lat}&lon=${lon}`);
    return r.display_name || `${lat.toFixed(3)}, ${lon.toFixed(3)}`;
  } catch { return `${lat.toFixed(3)}, ${lon.toFixed(3)}`; }
}

export async function getWeather(lat, lon, unit = 'celsius') {
  const wind = unit === 'fahrenheit' ? 'mph' : 'kmh';
  const url = `${FORECAST}?latitude=${lat}&longitude=${lon}&timezone=auto&temperature_unit=${unit}&wind_speed_unit=${wind}` +
    `&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,wind_direction_10m,surface_pressure` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max,sunrise,sunset&forecast_days=5`;
  return getJson(url);
}

export function currentPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('Geolocation is not supported by this browser.'));
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lon: p.coords.longitude }),
      (e) => reject(new Error(e.code === 1 ? 'Location permission denied. Enter a location manually.' : 'Could not determine your location.')),
      { timeout: 10000 }
    );
  });
}
