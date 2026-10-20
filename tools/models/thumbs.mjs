import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import puppeteer from 'puppeteer-core'; import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PK = path.join(ROOT, '../../public/packs/');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary' };
const srv = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const p = u.startsWith('/packs/') ? path.join(PK, u.slice(7)) : path.join(ROOT, u); if (!fs.existsSync(p)) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res); }).listen(0);
const port = srv.address().port;
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist'] });
const pg = await b.newPage(); await pg.setViewport({ width: 640, height: 480 });
for (const { id } of JSON.parse(fs.readFileSync(PK + 'index.json')).packs) {
  const m = JSON.parse(fs.readFileSync(PK + id + '/manifest.json'));
  const layer = m.model.layers.find((l) => l.system === 'integumentary') || m.model.layers.find((l) => l.system === 'muscular') || m.model.layers[0];
  await pg.goto(`http://localhost:${port}/render/thumb.html?file=/packs/${id}/${layer.lods[0].url}`);
  await pg.waitForFunction(() => document.title === 'DONE', { timeout: 120000 });
  const png = await pg.screenshot({ omitBackground: true });
  await sharp(png).trim({ threshold: 1 }).resize(560, 400, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 86 }).toFile(PK + id + '/thumb.webp');
  console.log('thumb', id);
}
await b.close(); srv.close();
