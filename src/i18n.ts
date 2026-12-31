import languagesIcon from "lucide-static/icons/languages.svg?raw";

const en = {
  homeTitle: "trz: one image, three parts, zero seams",
  homeDescription: "Cut a wide image into parts that line up to the pixel and download them in 4K. Nothing is uploaded.",
  home1: "One image.", home2: "Three parts.", home3: "Zero seams.",
  homeNote: "In 4K, right in your browser. Nothing is uploaded.",
  homeAction: "Cut an image",
  makeCut: "Make the cut", rejoin: "Put it back",
  toolDescription: "Drop, paste or open a wide image, choose 2 to 5 parts, preview the post and download every part in 4K. Free and private.",
  toolTitle: "trz: cut an image into parts that line up",
  toolHeading: "Cut an image into parts that line up",
  home: "trz, home",
  view: "View", cut: "Cut", preview: "Preview", open: "Open image", drop: "Drop to cut",
  startTitle: "Your wide image goes here", startNote: "Drag it in, paste it, or click to browse", startTouch: "Tap to choose it",
  trySample: "No image handy? Use the sample",
  postName: "Your name", postMeta: "@username · now", postText: "One shot, {n} parts.",
  parts: "Parts", ratio: "Shape of each part", shape: "Shape", zoom: "Zoom", whole: "Full", size: "Size", original: "Original", format: "Format",
  share: "Share", download: "Download",
  partLabel: "Part {i} of {n}", downloadPart: "Download part {i}", partDone: "Part {i} downloaded ({size}).",
  enlarged: "enlarged {x}×",
  opening: "Opening image…", preparing: "Preparing…",
  badFile: "That file could not be opened. Try a PNG, JPG or WebP.",
  noCanvas: "This browser cannot draw the image.",
  tooBig: "The image is too large to export in this browser.",
  failed: "The export failed.",
  done: "Done: {n} parts in a {size} ZIP.",
  heavy: "The heaviest part is {size}; if the network rejects it, use JPG.",
  zipSuffix: "parts", fallbackName: "image",
  switchTo: "Cambiar a español",
};
type Key = keyof typeof en;
const es: Record<Key, string> = {
  homeTitle: "trz: una imagen, tres partes, cero costuras",
  homeDescription: "Corta una imagen ancha en partes que encajan al píxel y descárgalas en 4K. Nada se sube.",
  home1: "Una imagen.", home2: "Tres partes.", home3: "Cero costuras.",
  homeNote: "En 4K, desde tu navegador. Nada se sube.",
  homeAction: "Cortar una imagen",
  makeCut: "Hacer el corte", rejoin: "Volver a unir",
  toolDescription: "Arrastra, pega o abre una imagen ancha, elige de 2 a 5 partes, mira cómo queda el post y descarga cada parte en 4K. Gratis y privado.",
  toolTitle: "trz: corta una imagen en partes que encajan",
  toolHeading: "Corta una imagen en partes que encajan",
  home: "trz, inicio",
  view: "Vista", cut: "Cortar", preview: "Vista previa", open: "Abrir imagen", drop: "Suelta para cortar",
  startTitle: "Aquí va tu imagen ancha", startNote: "Arrástrala, pégala o haz clic para buscarla", startTouch: "Toca para elegirla",
  trySample: "¿No tienes una a mano? Usa el ejemplo",
  postName: "Tu nombre", postMeta: "@usuario · ahora", postText: "Una sola toma, {n} partes.",
  parts: "Partes", ratio: "Proporción de cada parte", shape: "Proporción", zoom: "Zoom", whole: "Entera", size: "Tamaño", original: "Original", format: "Formato",
  share: "Compartir", download: "Descargar",
  partLabel: "Parte {i} de {n}", downloadPart: "Descargar la parte {i}", partDone: "Parte {i} descargada ({size}).",
  enlarged: "ampliada {x}×",
  opening: "Abriendo la imagen…", preparing: "Preparando…",
  badFile: "No se pudo abrir ese archivo. Prueba con un PNG, JPG o WebP.",
  noCanvas: "Este navegador no puede dibujar la imagen.",
  tooBig: "La imagen es demasiado grande para exportarla en este navegador.",
  failed: "No se pudo exportar.",
  done: "Listo: {n} partes en un ZIP de {size}.",
  heavy: "La parte más pesada ocupa {size}; si la red la rechaza, usa JPG.",
  zipSuffix: "partes", fallbackName: "imagen",
  switchTo: "Switch to English",
};

export type Lang = "en" | "es";
const STORE = "trz-lang";

/** The visitor's own choice wins; otherwise the first supported device language. */
export function pickLang(saved: string | null, device: readonly string[]): Lang {
  if (saved === "en" || saved === "es") return saved;
  for (const tag of device) {
    const base = tag.toLowerCase().split("-")[0];
    if (base === "en" || base === "es") return base;
  }
  return "en";
}

let lang: Lang = "en";

export function t(key: Key, values: Record<string, string | number> = {}) {
  return (lang === "es" ? es : en)[key].replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ""));
}
export const decimal = (n: number) =>
  n.toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const compact = (n: number) => n.toLocaleString(lang, { notation: "compact", maximumFractionDigits: 1 });

function apply() {
  const root = document.documentElement;
  root.lang = lang;
  document.title = t(root.dataset.title as Key);
  for (const el of document.querySelectorAll<HTMLElement>("[data-t]")) el.textContent = t(el.dataset.t as Key);
  for (const el of document.querySelectorAll<HTMLElement>("[data-label]")) el.setAttribute("aria-label", t(el.dataset.label as Key));
  document.querySelector('meta[name="description"]')!.setAttribute("content", t(root.dataset.description as Key));
  const button = document.getElementById("lang")!;
  button.setAttribute("aria-label", t("switchTo"));
  button.title = t("switchTo");
  root.classList.remove("wait");
}

export function startI18n(onChange?: () => void) {
  let saved: string | null = null;
  try { saved = localStorage.getItem(STORE); } catch { /* storage may be blocked */ }
  lang = pickLang(saved, navigator.languages);
  const button = document.getElementById("lang")!;
  button.innerHTML = languagesIcon;
  apply();
  button.addEventListener("click", () => {
    lang = lang === "en" ? "es" : "en";
    try { localStorage.setItem(STORE, lang); } catch { /* the choice lasts for this visit */ }
    apply();
    onChange?.();
  });
}
