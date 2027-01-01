import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, cpSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildWorker } from '../scripts/build-worker.mjs';

test('offline inventory includes the catalogue, lazy chunks and both detail levels plus joint assets', t => {
  const dir = mkdtempSync(join(tmpdir(),'vetcare-test-'));
  t.after(() => rmSync(dir,{recursive:true,force:true}));
  cpSync('public',dir,{recursive:true});
  mkdirSync(join(dir,'assets'));
  for (const file of ['index.html','assets/atlas.js','assets/theme.css']) writeFileSync(join(dir,file),'test');
  function inventory() {
    buildWorker(dir);
    return JSON.parse(readFileSync(join(dir,'sw.js'),'utf8').split('\n')[0].slice('const BUILD = '.length,-1));
  }
  const a = inventory();
  assert(a.shell.includes('assets/atlas.js') && a.shell.includes('assets/theme.css'));
  assert(a.shell.includes('packs/index.json'));
  assert.equal(Object.keys(a.packs).length,10);
  for (const id in a.packs) {
    assert(a.shell.includes('packs/' + id + '/manifest.json'));
    assert(a.shell.includes('packs/' + id + '/thumb.webp'));
  }
  for (const name of ['regions/stifle.json','regions/stifle.glb','models/skeleton_high.glb','models/skeleton_low.glb','simple.json'])
    assert(a.packs.dog.files.includes('packs/dog/' + name));
  writeFileSync(join(dir,'packs/dog/regions/stifle.glb'),'changed');
  const b = inventory();
  assert.notEqual(a.packs.dog.revision,b.packs.dog.revision);
  assert.equal(a.packs.cat.revision,b.packs.cat.revision);
});
