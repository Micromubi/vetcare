// Downloads the source models listed in models.config.mjs from Sketchfab and records their licence metadata.
// Usage:  SKETCHFAB_TOKEN=xxxx node download.mjs [nameFilter]
// The token comes from https://sketchfab.com/settings/password (API token). Never commit it.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SOURCES } from './sources.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = process.env.MODELS_SRC || path.join(HERE, 'source');
const TOKEN = process.env.SKETCHFAB_TOKEN;
if (!TOKEN) { console.error('Set SKETCHFAB_TOKEN first.'); process.exit(1); }
fs.mkdirSync(OUT, { recursive: true });
const only = process.argv[2];
const credits = [];
for (const [key, uid] of Object.entries(SOURCES)) {
  const meta = await (await fetch(`https://api.sketchfab.com/v3/models/${uid}`)).json();
  credits.push({ key, uid, title: meta.name, author: meta.user?.displayName || meta.user?.username, authorUrl: meta.user?.profileUrl, license: meta.license?.label, licenseUrl: meta.license?.url || '', url: meta.viewerUrl });
  if (only && !key.includes(only)) continue;
  const file = path.join(OUT, `${key}.glb`);
  if (fs.existsSync(file)) { console.log('have', key); continue; }
  const dl = await (await fetch(`https://api.sketchfab.com/v3/models/${uid}/download`, { headers: { Authorization: `Token ${TOKEN}` } })).json();
  if (!dl.glb?.url) { console.log('no GLB for', key, JSON.stringify(dl).slice(0, 120)); continue; }
  fs.writeFileSync(file, Buffer.from(await (await fetch(dl.glb.url)).arrayBuffer()));
  console.log('downloaded', key, (fs.statSync(file).size / 1e6).toFixed(1), 'MB');
  await new Promise((r) => setTimeout(r, 1500)); // be polite: Sketchfab rate-limits bursts
}
fs.writeFileSync(path.join(HERE, 'credits.json'), JSON.stringify(credits, null, 1));
