import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Inventory the actual production build, including lazy chunks, translations and
// nested region assets. Only a changed pack needs another download.
export function buildWorker(dir) {
  const read = path => readFileSync(join(dir, path));
  const files = (base = '') => readdirSync(join(dir, base), { withFileTypes: true })
    .flatMap(item => item.isDirectory() ? files(base + item.name + '/') : [base + item.name]);
  const revision = paths => {
    const hash = createHash('sha256');
    for (const path of paths) hash.update(path).update(read(path));
    return hash.digest('hex').slice(0, 20);
  };
  const packs = {};
  const shell = ['index.html', 'manifest.webmanifest', 'icon.svg', 'packs/index.json', ...files('assets/')];
  for (const { id, path } of JSON.parse(read('packs/index.json')).packs) {
    const base = 'packs/' + id + '/';
    const manifest = JSON.parse(read('packs/' + path));
    shell.push('packs/' + path, base + 'thumb.webp');
    for (const layer of manifest.model?.layers || []) if (layer.preview) shell.push(base + layer.preview);
    const paths = files(base);
    packs[id] = { revision: revision(paths), files: paths.filter(p => !shell.includes(p)) };
  }
  const index = { shell, revision: revision(shell), packs };
  const template = readFileSync(new URL('./worker.js', import.meta.url), 'utf8');
  writeFileSync(join(dir, 'sw.js'), 'const BUILD = ' + JSON.stringify(index) + ';\n' + template);
}
