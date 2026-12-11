import assert from 'node:assert';
import { validateRange } from './weather.js';
import { toCSV, toXML, toMarkdown } from './exporters.js';

const bad = (a, b) => assert.throws(() => validateRange(a, b));
bad('2024-02-30', '2024-03-01'); bad('2024-03-05', '2024-03-01'); bad('x', 'y'); bad('2024-01-01', '2024-03-01');
validateRange('2024-01-01', '2024-01-10');
const rec = [{ id: 1, location_name: 'Paris, "FR"', latitude: 1, longitude: 2, start_date: 'a', end_date: 'b', notes: 'x&y',
  days: [{ date: 'd', temp_max: 1, temp_min: 0, precipitation: 0, weather_code: 1 }] }];
assert.ok(toCSV(rec).includes('"Paris, ""FR"""'));
assert.ok(toXML(rec).includes('x&amp;y'));
assert.ok(toMarkdown(rec).includes('| d | 1 | 0 | 0 |'));
console.log('All tests passed');
