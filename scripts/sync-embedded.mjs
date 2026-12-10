// scripts/sync-embedded.mjs — copy scholarships.json into index.html EMBEDDED
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const jsonPath = resolve(root, 'scholarships.json');
const htmlPath = resolve(root, 'index.html');
const marker = /const EMBEDDED=.*?;\n(?=function mapS)/s;

const data = JSON.parse(readFileSync(jsonPath, 'utf8'));
let html = readFileSync(htmlPath, 'utf8');
if (!marker.test(html)) {
  console.error('Could not find EMBEDDED block before function mapS in index.html');
  process.exit(1);
}
html = html.replace(marker, `const EMBEDDED=${JSON.stringify(data)};\n`);
writeFileSync(htmlPath, html);
console.log(`Synced EMBEDDED (${data.scholarships.length} scholarships)`);