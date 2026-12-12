import { useState } from 'react';
import { resolveLocation, getWeather, currentPosition, describe } from './api.js';

// TODO: put your name and paste PM Accelerator's description from their LinkedIn page.
const MY_NAME = 'SUJIT KUMAR';
const PMA_INFO = 'Product Manager Accelerator (PM Accelerator):';

export default function App() {
  const [query, setQuery] = useState('');
  const [unit, setUnit] = useState('celsius');
  const [place, setPlace] = useState(null);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const sym = unit === 'celsius' ? '°C' : '°F';

  async function load(loc, u = unit) {
    setLoading(true); setError('');
    try {
      const w = await getWeather(loc.lat, loc.lon, u);
      setPlace(loc); setData(w);
    } catch (e) { setError(e.message); setData(null); }
    finally { setLoading(false); }
  }

  async function search(e) {
    e.preventDefault();
    setLoading(true); setError('');
    try { await load(await resolveLocation(query)); }
    catch (err) { setError(err.message); setData(null); setLoading(false); }
  }

  async function useMyLocation() {
    setLoading(true); setError('');
    try {
      const { lat, lon } = await currentPosition();
      await load({ lat, lon, name: `Your location (${lat.toFixed(2)}, ${lon.toFixed(2)})` });
    } catch (err) { setError(err.message); setLoading(false); }
  }

  function toggleUnit() {
    const u = unit === 'celsius' ? 'fahrenheit' : 'celsius';
    setUnit(u);
    if (place) load(place, u);
  }

  const c = data?.current;
  return (
    <main className="container">
      <h1>🌦️ Weather App</h1>
      <form onSubmit={search} className="search">
        <input value={query} onChange={(e) => setQuery(e.target.value)}
               placeholder="City, zip code, landmark or lat, lon" aria-label="Location" />
        <button type="submit" disabled={loading}>Search</button>
        <button type="button" onClick={useMyLocation} disabled={loading}>📍 My location</button>
        <button type="button" onClick={toggleUnit} className="ghost">{sym}</button>
      </form>

      {loading && <p className="info">Loading…</p>}
      {error && <p className="error" role="alert">⚠️ {error}</p>}

      {c && (
        <>
          <section className="card current">
            <h2>{place.name}</h2>
            <div className="big">{describe(c.weather_code)[1]} {Math.round(c.temperature_2m)}{sym}</div>
            <p>{describe(c.weather_code)[0]} · Feels like {Math.round(c.apparent_temperature)}{sym}</p>
            <ul className="details">
              <li>💧 Humidity: {c.relative_humidity_2m}%</li>
              <li>💨 Wind: {c.wind_speed_10m} {unit === 'celsius' ? 'km/h' : 'mph'} ({c.wind_direction_10m}°)</li>
              <li>🌧️ Precipitation: {c.precipitation} mm</li>
              <li>🧭 Pressure: {Math.round(c.surface_pressure)} hPa</li>
              <li>🌅 Sunrise {data.daily.sunrise[0].slice(11)} · 🌇 Sunset {data.daily.sunset[0].slice(11)}</li>
            </ul>
          </section>

          <h3>5-Day Forecast</h3>
          <section className="forecast">
            {data.daily.time.map((d, i) => {
              const [label, icon] = describe(data.daily.weather_code[i]);
              return (
                <div className="card day" key={d}>
                  <strong>{new Date(d + 'T00:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</strong>
                  <div className="icon">{icon}</div>
                  <small>{label}</small>
                  <div>{Math.round(data.daily.temperature_2m_max[i])}{sym} / {Math.round(data.daily.temperature_2m_min[i])}{sym}</div>
                  <small>☔ {data.daily.precipitation_probability_max[i] ?? 0}% · UV {data.daily.uv_index_max[i]}</small>
                </div>
              );
            })}
          </section>
        </>
      )}

      <footer>
        <p><strong>Built by {MY_NAME}</strong></p>
        <p>{PMA_INFO}</p>
      </footer>
    </main>
  );
}
