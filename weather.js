// External API helpers (Open-Meteo for geocoding + weather, Nominatim fallback).
const dayMs = 86400000;

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

async function getJson(url, what) {
  let res;
  try { res = await fetch(url, { headers: { 'User-Agent': 'weather-assessment/1.0' } }); }
  catch { throw new HttpError(502, `${what} is unreachable. Try again later.`); }
  if (!res.ok) throw new HttpError(502, `${what} returned ${res.status}.`);
  return res.json();
}

// Validates the location really exists; accepts "lat, lon", city, zip, landmark (fuzzy match).
export async function geocode(q) {
  q = String(q || '').trim();
  if (!q) throw new HttpError(400, 'location is required');
  const gps = q.match(/^(-?\d+(\.\d+)?)\s*[, ]\s*(-?\d+(\.\d+)?)$/);
  if (gps) {
    const lat = +gps[1], lon = +gps[3];
    if (Math.abs(lat) > 90 || Math.abs(lon) > 180) throw new HttpError(400, 'GPS coordinates out of range');
    return { name: `${lat}, ${lon}`, lat, lon };
  }
  const g = await getJson(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1`, 'Geocoding service');
  if (g.results?.length) {
    const r = g.results[0];
    return { name: [r.name, r.admin1, r.country].filter(Boolean).join(', '), lat: r.latitude, lon: r.longitude };
  }
  const n = await getJson(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`, 'Nominatim');
  if (n.length) return { name: n[0].display_name, lat: +n[0].lat, lon: +n[0].lon };
  throw new HttpError(404, `Location "${q}" could not be found`);
}

const isoDate = /^\d{4}-\d{2}-\d{2}$/;
export function validateRange(start, end) {
  if (!isoDate.test(start || '') || !isoDate.test(end || '')) throw new HttpError(400, 'Dates must be YYYY-MM-DD');
  const s = new Date(start + 'T00:00:00Z'), e = new Date(end + 'T00:00:00Z');
  if (isNaN(s) || isNaN(e) || s.toISOString().slice(0, 10) !== start || e.toISOString().slice(0, 10) !== end)
    throw new HttpError(400, 'Invalid calendar date');
  if (e < s) throw new HttpError(400, 'End date must be on or after start date');
  const days = (e - s) / dayMs + 1;
  if (days > 31) throw new HttpError(400, 'Date range cannot exceed 31 days');
  const today = new Date(); today.setUTCHours(0, 0, 0, 0);
  if (e - today > 15 * dayMs) throw new HttpError(400, 'Forecast is only available up to 15 days ahead');
  if (s < new Date('1940-01-01')) throw new HttpError(400, 'Dates before 1940 are not supported');
}

// Past dates -> archive API; recent/future -> forecast API.
export async function fetchDailyWeather(lat, lon, start, end) {
  const today = new Date(); today.setUTCHours(0, 0, 0, 0);
  const useArchive = (today - new Date(start + 'T00:00:00Z')) / dayMs > 90;
  const base = useArchive ? 'https://archive-api.open-meteo.com/v1/archive' : 'https://api.open-meteo.com/v1/forecast';
  const url = `${base}?latitude=${lat}&longitude=${lon}&start_date=${start}&end_date=${end}` +
    `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weather_code&timezone=auto`;
  const d = (await getJson(url, 'Weather service')).daily;
  if (!d?.time?.length) throw new HttpError(502, 'No weather data returned for that range');
  return d.time.map((date, i) => ({
    date, temp_max: d.temperature_2m_max[i], temp_min: d.temperature_2m_min[i],
    precipitation: d.precipitation_sum[i], weather_code: d.weather_code[i],
  }));
}

export async function currentWeather(lat, lon) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&timezone=auto` +
    `&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,precipitation,weather_code` +
    `&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max&forecast_days=5`;
  return getJson(url, 'Weather service');
}
