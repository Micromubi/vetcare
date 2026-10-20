// Content source abstraction.
// Default: static JSON packs under /packs (works offline, zero backend).
// Set VITE_CONTENT_SOURCE=cms and VITE_CMS_URL to read the same shapes from a headless CMS
// (Strapi/Sanity/Directus) so vets can update content without an app release.
// Adding an animal = add a folder under public/packs/<id>/ and an entry in packs/index.json. No code changes.

const BASE = import.meta.env.BASE_URL || './';
const SOURCE = import.meta.env.VITE_CONTENT_SOURCE || 'static';
const CMS_URL = import.meta.env.VITE_CMS_URL || '';

async function getJSON(url) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`Failed to load ${url}: ${res.status}`);
  return res.json();
}

const staticSource = {
  async listPacks() {
    const idx = await getJSON(`${BASE}packs/index.json`);
    return Promise.all(
      idx.packs.map(async (p) => {
        const manifest = await getJSON(`${BASE}packs/${p.path}`);
        return { ...manifest, _base: `${BASE}packs/${p.id}/` };
      })
    );
  },
  async loadPack(manifest, locale = 'en') {
    const files = manifest.files;
    const entries = await Promise.all(
      Object.entries(files).map(async ([key, file]) => [key, await getJSON(manifest._base + file)])
    );
    const data = Object.fromEntries(entries);
    // Locale overlays: manifest.locales[locale][key] -> JSON array of partial records merged by id.
    const overlay = manifest.locales?.[locale];
    if (overlay) {
      for (const [key, file] of Object.entries(overlay)) {
        try {
          const patch = await getJSON(manifest._base + file);
          const byId = Object.fromEntries(patch.map((r) => [r.id, r]));
          data[key] = data[key].map((r) => (byId[r.id] ? { ...r, ...byId[r.id] } : r));
        } catch (e) {
          console.warn('Locale overlay missing', file, e);
        }
      }
    }
    return { manifest, ...data };
  },
  packFileUrls(manifest) {
    const urls = [`${BASE}packs/index.json`, manifest._base + 'manifest.json', ...Object.values(manifest.files).map((f) => manifest._base + f)];
    (manifest.model?.lods || []).forEach((l) => urls.push(manifest._base + l.url));
    (manifest.model?.layers || []).forEach((layer) => layer.lods.forEach((l) => urls.push(manifest._base + l.url)));
    return urls;
  },
};

// CMS adapter — expects REST endpoints returning the same JSON shapes as the static packs.
//   GET {CMS_URL}/packs                -> [manifest]
//   GET {CMS_URL}/packs/:id/:fileKey   -> array (structures|playbooks|remedies|quiz|symptoms)
const cmsSource = {
  async listPacks() {
    const list = await getJSON(`${CMS_URL}/packs`);
    return list.map((m) => ({ ...m, _base: `${CMS_URL}/packs/${m.id}/` }));
  },
  async loadPack(manifest, locale = 'en') {
    const keys = Object.keys(manifest.files);
    const entries = await Promise.all(keys.map(async (k) => [k, await getJSON(`${CMS_URL}/packs/${manifest.id}/${k}?locale=${locale}`)]));
    return { manifest, ...Object.fromEntries(entries) };
  },
  packFileUrls(manifest) {
    return Object.keys(manifest.files).map((k) => `${CMS_URL}/packs/${manifest.id}/${k}`);
  },
};

export const content = SOURCE === 'cms' ? cmsSource : staticSource;
