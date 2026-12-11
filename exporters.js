import PDFDocument from 'pdfkit';

export const rows = (records) => records.flatMap((r) =>
  r.days.length ? r.days.map((d) => ({ id: r.id, location: r.location_name, lat: r.latitude, lon: r.longitude,
    start: r.start_date, end: r.end_date, notes: r.notes, ...d }))
  : [{ id: r.id, location: r.location_name, lat: r.latitude, lon: r.longitude, start: r.start_date, end: r.end_date, notes: r.notes }]);

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const csvCell = (v) => { v = String(v ?? ''); return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; };

export function toCSV(records) {
  const cols = ['id', 'location', 'lat', 'lon', 'start', 'end', 'notes', 'date', 'temp_max', 'temp_min', 'precipitation', 'weather_code'];
  return [cols.join(','), ...rows(records).map((r) => cols.map((c) => csvCell(r[c])).join(','))].join('\n');
}

export function toXML(records) {
  const body = records.map((r) => `  <search id="${r.id}">
    <location>${esc(r.location_name)}</location>
    <latitude>${r.latitude}</latitude><longitude>${r.longitude}</longitude>
    <startDate>${r.start_date}</startDate><endDate>${r.end_date}</endDate>
    <notes>${esc(r.notes)}</notes>
    <days>
${r.days.map((d) => `      <day date="${d.date}" tempMax="${d.temp_max}" tempMin="${d.temp_min}" precipitation="${d.precipitation}" weatherCode="${d.weather_code}"/>`).join('\n')}
    </days>
  </search>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<searches>\n${body}\n</searches>`;
}

export function toMarkdown(records) {
  return '# Weather Records\n\n' + records.map((r) =>
    `## #${r.id} ${r.location_name}\n- Range: ${r.start_date} to ${r.end_date}\n- Coordinates: ${r.latitude}, ${r.longitude}\n- Notes: ${r.notes || '-'}\n\n| Date | Max °C | Min °C | Precip mm |\n|---|---|---|---|\n` +
    r.days.map((d) => `| ${d.date} | ${d.temp_max} | ${d.temp_min} | ${d.precipitation} |`).join('\n')).join('\n\n');
}

export function toPDF(records, res) {
  const doc = new PDFDocument({ margin: 40 });
  doc.pipe(res);
  doc.fontSize(18).text('Weather Records', { underline: true }).moveDown();
  for (const r of records) {
    doc.fontSize(13).text(`#${r.id}  ${r.location_name}`);
    doc.fontSize(10).text(`Range: ${r.start_date} to ${r.end_date}   (${r.latitude}, ${r.longitude})`);
    if (r.notes) doc.text(`Notes: ${r.notes}`);
    r.days.forEach((d) => doc.text(`  ${d.date}   max ${d.temp_max}°C   min ${d.temp_min}°C   precip ${d.precipitation} mm`));
    doc.moveDown();
  }
  doc.end();
}
