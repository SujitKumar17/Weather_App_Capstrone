import express from 'express';
import db from './db.js';
import { HttpError, geocode, validateRange, fetchDailyWeather, currentWeather } from './weather.js';
import { toCSV, toXML, toMarkdown, toPDF } from './exporters.js';

const app = express();
app.use(express.json());
app.use(express.static('public'));

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const withDays = (s) => s && ({ ...s, days: db.prepare('SELECT date,temp_max,temp_min,precipitation,weather_code FROM daily_weather WHERE search_id=? ORDER BY date').all(s.id) });
const all = () => db.prepare('SELECT * FROM searches ORDER BY id DESC').all().map(withDays);
const one = (id) => withDays(db.prepare('SELECT * FROM searches WHERE id=?').get(id));

const saveDays = db.transaction((id, days) => {
  db.prepare('DELETE FROM daily_weather WHERE search_id=?').run(id);
  const ins = db.prepare('INSERT INTO daily_weather (search_id,date,temp_max,temp_min,precipitation,weather_code) VALUES (?,?,?,?,?,?)');
  days.forEach((d) => ins.run(id, d.date, d.temp_max, d.temp_min, d.precipitation, d.weather_code));
});

// ---------- Live weather (no DB) ----------
app.get('/api/current', wrap(async (req, res) => {
  const loc = await geocode(req.query.location);
  res.json({ location: loc, weather: await currentWeather(loc.lat, loc.lon), integrations: links(loc) });
}));

// ---------- CREATE ----------
app.post('/api/searches', wrap(async (req, res) => {
  const { location, start_date, end_date, notes = '' } = req.body || {};
  validateRange(start_date, end_date);
  const loc = await geocode(location);
  const days = await fetchDailyWeather(loc.lat, loc.lon, start_date, end_date);
  const info = db.prepare('INSERT INTO searches (query,location_name,latitude,longitude,start_date,end_date,notes) VALUES (?,?,?,?,?,?,?)')
    .run(location, loc.name, loc.lat, loc.lon, start_date, end_date, String(notes).slice(0, 500));
  saveDays(info.lastInsertRowid, days);
  res.status(201).json({ ...one(info.lastInsertRowid), integrations: links(loc) });
}));

// ---------- READ ----------
app.get('/api/searches', (req, res) => {
  const q = (req.query.q || '').toString().toLowerCase();
  res.json(all().filter((s) => !q || s.location_name.toLowerCase().includes(q)));
});
app.get('/api/searches/:id', (req, res) => {
  const s = one(req.params.id);
  if (!s) throw new HttpError(404, 'Record not found');
  res.json({ ...s, integrations: links({ name: s.location_name, lat: s.latitude, lon: s.longitude }) });
});

// ---------- UPDATE (location and/or date range and/or notes; data is re-validated + re-fetched) ----------
app.put('/api/searches/:id', wrap(async (req, res) => {
  const cur = one(req.params.id);
  if (!cur) throw new HttpError(404, 'Record not found');
  const b = req.body || {};
  const start = b.start_date ?? cur.start_date, end = b.end_date ?? cur.end_date;
  const notes = b.notes ?? cur.notes;
  validateRange(start, end);
  let loc = { name: cur.location_name, lat: cur.latitude, lon: cur.longitude };
  const q = b.location ?? cur.query;
  if (b.location && b.location !== cur.query) loc = await geocode(b.location);
  const days = await fetchDailyWeather(loc.lat, loc.lon, start, end);
  db.prepare("UPDATE searches SET query=?,location_name=?,latitude=?,longitude=?,start_date=?,end_date=?,notes=?,updated_at=CURRENT_TIMESTAMP WHERE id=?")
    .run(q, loc.name, loc.lat, loc.lon, start, end, String(notes).slice(0, 500), cur.id);
  saveDays(cur.id, days);
  res.json(one(cur.id));
}));

// ---------- DELETE ----------
app.delete('/api/searches/:id', (req, res) => {
  const r = db.prepare('DELETE FROM searches WHERE id=?').run(req.params.id);
  if (!r.changes) throw new HttpError(404, 'Record not found');
  res.status(204).end();
});

// ---------- EXPORT ----------
app.get('/api/export.:fmt', (req, res) => {
  const data = all();
  const f = req.params.fmt;
  const send = (type, body) => res.type(type).set('Content-Disposition', `attachment; filename="weather.${f}"`).send(body);
  if (f === 'json') return send('application/json', JSON.stringify(data, null, 2));
  if (f === 'csv') return send('text/csv', toCSV(data));
  if (f === 'xml') return send('application/xml', toXML(data));
  if (f === 'md') return send('text/markdown', toMarkdown(data));
  if (f === 'pdf') { res.type('application/pdf').set('Content-Disposition', 'attachment; filename="weather.pdf"'); return toPDF(data, res); }
  throw new HttpError(400, 'Unsupported format. Use json, csv, xml, md or pdf');
});

// ---------- API integration (no key needed): Google Maps embed + YouTube search ----------
function links({ name, lat, lon }) {
  return {
    googleMapsUrl: `https://www.google.com/maps?q=${lat},${lon}`,
    googleMapsEmbed: `https://maps.google.com/maps?q=${lat},${lon}&z=11&output=embed`,
    youtubeSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(name + ' travel')}`,
  };
}

app.use((req, res, next) => (req.path.startsWith('/api') ? next(new HttpError(404, 'Route not found')) : next()));
app.use((err, req, res, _next) => {
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Internal server error' : err.message });
});

const PORT = process.env.PORT || 3000;
if (process.argv[1].endsWith('server.js')) app.listen(PORT, () => console.log(`http://localhost:${PORT}`));
export default app;
