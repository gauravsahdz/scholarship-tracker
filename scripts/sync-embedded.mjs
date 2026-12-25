// scripts/sync-embedded.mjs — copy scholarships.json into js/data.js for file:// opens
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const jsonPath = resolve(root, 'scholarships.json');
const dataPath = resolve(root, 'js/data.js');

const data = JSON.parse(readFileSync(jsonPath, 'utf8'));
writeFileSync(dataPath, `window.SCHOLARSHIP_DATA=${JSON.stringify(data)};\n`);
console.log(`Synced SCHOLARSHIP_DATA (${data.scholarships.length} scholarships)`);
