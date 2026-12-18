import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const file = resolve(process.cwd(), 'besttrade-studio/manifest.json');
const manifest = JSON.parse(readFileSync(file, 'utf8'));
const errors = [];
if (manifest.manifestVersion !== 1) errors.push('manifestVersion must be 1');
if (!manifest.adapter?.id) errors.push('adapter.id is required');
if (!Array.isArray(manifest.areas) || manifest.areas.length !== 10) errors.push('Expected exactly 10 editable areas');
const ids = new Set();
for (const area of manifest.areas || []) {
  if (!area.id || !area.label || !area.selection?.selector) errors.push('Each area needs id, label and selection.selector');
  if (ids.has(area.id)) errors.push('Duplicate area id: ' + area.id);
  ids.add(area.id);
  if (!Array.isArray(area.sourceFiles) || !area.sourceFiles.length) errors.push('Area needs sourceFiles: ' + area.id);
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('Validated ' + manifest.areas.length + ' Besttrade Studio areas.');
