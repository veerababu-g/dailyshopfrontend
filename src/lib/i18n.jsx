import { createContext, useContext, useState } from 'react';
import TE from './te.js';

// Strings in the app are written in English and looked up here. Missing translations fall back to English.
let current = localStorage.getItem('lang') || 'en';
export const tr = (s) => (current === 'te' && typeof s === 'string' ? TE[s] || s : s);
export const currentLang = () => current;

const Ctx = createContext(null);
export const useLang = () => useContext(Ctx);
export function LangProvider({ children }) {
  const [lang, set] = useState(current);
  const setLang = (l) => { current = l === 'te' ? 'te' : 'en'; localStorage.setItem('lang', current); set(current); };
  return <Ctx.Provider value={{ lang, setLang }}>{children}</Ctx.Provider>;
}
export function LanguageSelect({ className = '', onChange }) {
  const { lang, setLang } = useLang();
  return (
    <select aria-label="Language / భాష" value={lang} className={className}
      onChange={(e) => { setLang(e.target.value); onChange?.(e.target.value); }}>
      <option value="en">English</option>
      <option value="te">తెలుగు</option>
    </select>
  );
}
