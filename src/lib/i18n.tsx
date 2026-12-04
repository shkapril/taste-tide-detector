import { useSyncExternalStore } from 'react';
import { ko } from '@/lib/i18nKo';

export type Lang = 'en' | 'ko';
const KEY = 'appLanguage';
const listeners = new Set<() => void>();

const initial = (): Lang => {
  if (typeof window === 'undefined') return 'en';
  const saved = localStorage.getItem(KEY);
  if (saved === 'en' || saved === 'ko') return saved;
  return navigator.language?.toLowerCase().startsWith('ko') ? 'ko' : 'en';
};

let current: Lang = initial();
if (typeof document !== 'undefined') document.documentElement.lang = current;

export const getLang = () => current;
export const setLang = (lang: Lang) => {
  current = lang;
  localStorage.setItem(KEY, lang);
  document.documentElement.lang = lang;
  listeners.forEach(l => l());
};
const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };

/** Translate an English UI string; falls back to English when no Korean entry exists. */
export const translate = (en: string, lang: Lang = current, vars?: Record<string, string | number>) => {
  let s = lang === 'ko' ? ko[en] ?? en : en;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
};

/** Country names share spellings with ingredients (Turkey), so they may use a 'country:' key. */
export const countryName = (name: string, lang: Lang = current) =>
  lang === 'ko' ? ko[`country:${name}`] ?? ko[name] ?? name : name;

export const useLang = () => useSyncExternalStore(subscribe, getLang, getLang);
export const useT = () => {
  const lang = useLang();
  return (en: string, vars?: Record<string, string | number>) => translate(en, lang, vars);
};

export const LanguageToggle = () => {
  const lang = useLang();
  return (
    <div className="fixed top-3 right-3 z-50 flex rounded-full bg-card/90 backdrop-blur chic-border text-xs font-medium overflow-hidden shadow-sm" role="group" aria-label="Language">
      {(['en', 'ko'] as Lang[]).map(l => (
        <button key={l} type="button" onClick={() => setLang(l)} aria-pressed={lang === l}
          className={`px-3 py-1.5 transition-colors ${lang === l ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}>
          {l === 'en' ? 'EN' : '한국어'}
        </button>
      ))}
    </div>
  );
};
