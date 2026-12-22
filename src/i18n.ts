import { getLocales } from 'expo-localization';

export let lang: 'tr' | 'en' = 'en';
try {
  lang = getLocales()[0]?.languageCode === 'tr' ? 'tr' : 'en';
} catch {}
/** Kısa çeviri yardımcıları: metin kullanıldığı yerde iki dilde yazılır */
export const L = (tr: string, en: string) => (lang === 'tr' ? tr : en);
export const pick = (p: [string, string]) => (lang === 'tr' ? p[0] : p[1]);
export const locale = lang === 'tr' ? 'tr-TR' : 'en-US';
export const upper = (s: string) => s.toLocaleUpperCase(locale);
export const fmtDate = (ms: number) => new Date(ms).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });
