import en from './locales/en.json';
import fr from './locales/fr.json';
import es from './locales/es.json';
import pt from './locales/pt.json';
import sw from './locales/sw.json';

// English is the default; strings come from the Android resources.
const dictionaries = { en, fr, es, pt, sw };
export const LANGUAGES = { en: 'English', fr: 'Français', es: 'Español', pt: 'Português', sw: 'Kiswahili' };
let current = 'en';

export function setLanguage(preferred) {
  const code = String(preferred || navigator.language || 'en').slice(0, 2);
  current = dictionaries[code] ? code : 'en';
  document.documentElement.lang = current;
  return current;
}

export const getLanguage = () => current;

export function t(key, ...args) {
  const text = dictionaries[current][key] ?? en[key] ?? key;
  return args.reduce((out, value, i) => out.replace(`%${i + 1}$s`, value), text);
}
