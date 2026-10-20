import en from '../locales/en.json';
import fr from '../locales/fr.json';

// UI strings. Content strings (anatomy, playbooks) are localised per pack via manifest.locales overlays.
export const LOCALES = { en: { label: 'English', strings: en }, fr: { label: 'Français', strings: fr } };

export function makeT(locale) {
  const dict = LOCALES[locale]?.strings || en;
  return (key, vars) => {
    let s = dict[key] ?? en[key] ?? key;
    if (vars) Object.entries(vars).forEach(([k, v]) => (s = s.replace(`{${k}}`, v)));
    return s;
  };
}
