// usage: node shot.mjs out.png "file1.glb,file2.glb" [opacities]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import puppeteer from 'puppeteer-core';
import { fileURLToPath } from 'node:url';
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.glb':'model/gltf-binary','.json':'application/json'};
const srv = http.createServer((req,res)=>{ const u=decodeURIComponent(req.url.split('?')[0]); const p=u.startsWith('/packs/')?path.join(ROOT,'../../public',u):path.join(ROOT,u); if(!fs.existsSync(p)){res.writeHead(404);return res.end();} res.writeHead(200,{'content-type':types[path.extname(p)]||'application/octet-stream'}); fs.createReadStream(p).pipe(res); }).listen(0);
const port = srv.address().port;
const [out, files, opac=''] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe', headless:'new', args:['--use-angle=d3d11','--enable-webgl','--ignore-gpu-blocklist'] });
const pg = await b.newPage(); await pg.setViewport({width:1024,height:768});
pg.on('console', m=>{ if(m.type()==='error') console.log('console:', m.text()); }); pg.on('pageerror', e=>console.log('pageerror', e.message));
await pg.goto(`http://localhost:${port}/render/view.html?files=${files.split(',').map(f=>'/'+f).join(',')}&opacity=${opac}`);
await pg.waitForFunction(()=>document.title.startsWith('DONE'),{timeout:600000});
console.log(path.basename(out), (await pg.title()).slice(5));
await pg.screenshot({path:out}); await b.close(); srv.close();
