import languagesIcon from "lucide-static/icons/languages.svg?raw";
import { en, es, type Key, type Lang } from "./strings";

const STORE = "trz-lang";
// Each language has its own static page, so the page itself says which one it is.
let lang: Lang = document.documentElement.lang === "es" ? "es" : "en";

export function t(key: Key, values: Record<string, string | number> = {}) {
  return (lang === "es" ? es : en)[key].replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ""));
}
export const decimal = (n: number) =>
  n.toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const compact = (n: number) => n.toLocaleString(lang, { notation: "compact", maximumFractionDigits: 1 });

const localPath = (path: string, to: Lang) => (to === "es" ? `/es${path}` : path);

function apply() {
  const root = document.documentElement;
  root.lang = lang;
  document.title = t(root.dataset.title as Key);
  document.querySelector('meta[name="description"]')!.setAttribute("content", t(root.dataset.description as Key));
  for (const el of document.querySelectorAll<HTMLElement>("[data-t]")) el.textContent = t(el.dataset.t as Key);
  for (const el of document.querySelectorAll<HTMLElement>("[data-label]")) el.setAttribute("aria-label", t(el.dataset.label as Key));
  for (const el of document.querySelectorAll<HTMLElement>("[data-path]")) el.setAttribute("href", localPath(el.dataset.path!, lang));
  const link = document.getElementById("lang") as HTMLAnchorElement;
  const other = lang === "en" ? "es" : "en";
  link.href = localPath(root.dataset.page!, other);
  link.hreflang = other;
}

/** The language link works as a plain link; with JavaScript it switches in place and keeps your image. */
export function startI18n(onChange?: () => void) {
  const link = document.getElementById("lang")!;
  link.innerHTML = languagesIcon;
  link.addEventListener("click", (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    lang = lang === "en" ? "es" : "en";
    try { localStorage.setItem(STORE, lang); } catch { /* the choice lasts for this visit */ }
    history.replaceState(null, "", localPath(document.documentElement.dataset.page!, lang));
    apply();
    onChange?.();
  });
}
