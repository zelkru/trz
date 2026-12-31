export type Lang = "en" | "es";

export const en = {
  homeTitle: "trz: split a wide image into seamless slides for X",
  homeDescription: "Split a wide image into 2 to 5 parts that line up to the pixel and download them in 4K. Free, no sign-up, and nothing is uploaded.",
  home1: "One image.", home2: "Three parts.", home3: "Zero seams.",
  homeNote: "In 4K, right in your browser. Nothing is uploaded.",
  homeAction: "Cut an image",
  makeCut: "Make the cut", rejoin: "Put it back",
  faqTitle: "Good to know",
  faq1: "How do I split an image for X?", faq1a: "Open the editor, drop in a wide image and choose how many parts you want. Download them and add them to one post in order.",
  faq2: "Which images work best?", faq2a: "Wide ones, such as panoramas and screenshots. Three parts in 4:5 need an image about 2.4 times wider than it is tall. Anything outside the frame is cropped.",
  faq3: "Are my images uploaded?", faq3a: "No. The cutting happens in your browser, and your files never leave your device.",
  faq4: "Does 4K make a small photo sharper?", faq4a: "No. It gives you a larger file, not more detail. For the exact original pixels, choose Original.",
  toolDescription: "Drop, paste or open a wide image, choose 2 to 5 parts, preview the post and download every part in 4K. Free and private.",
  toolTitle: "Image splitter: cut a photo into 2 to 5 parts in 4K | trz",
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
export type Key = keyof typeof en;
export const es: Record<Key, string> = {
  homeTitle: "trz: divide una imagen en partes sin costuras para X",
  homeDescription: "Divide una imagen ancha en 2 a 5 partes que encajan al píxel y descárgalas en 4K. Gratis, sin registro y sin subir nada.",
  home1: "Una imagen.", home2: "Tres partes.", home3: "Cero costuras.",
  homeNote: "En 4K, desde tu navegador. Nada se sube.",
  homeAction: "Cortar una imagen",
  makeCut: "Hacer el corte", rejoin: "Volver a unir",
  faqTitle: "Bueno saberlo",
  faq1: "¿Cómo divido una imagen para X?", faq1a: "Abre el editor, suelta una imagen ancha y elige cuántas partes quieres. Descárgalas y añádelas en orden a una misma publicación.",
  faq2: "¿Qué imágenes funcionan mejor?", faq2a: "Las anchas, como panorámicas y capturas de pantalla. Tres partes en 4:5 piden una imagen unas 2,4 veces más ancha que alta. Lo que queda fuera del encuadre se recorta.",
  faq3: "¿Se suben mis imágenes?", faq3a: "No. El corte ocurre en tu navegador y tus archivos no salen de tu dispositivo.",
  faq4: "¿El 4K hace más nítida una foto pequeña?", faq4a: "No. Obtienes un archivo más grande, no más detalle. Si quieres los píxeles exactos, elige Original.",
  toolDescription: "Arrastra, pega o abre una imagen ancha, elige de 2 a 5 partes, mira cómo queda el post y descarga cada parte en 4K. Gratis y privado.",
  toolTitle: "Dividir una imagen en 2 a 5 partes en 4K, gratis | trz",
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

/** The visitor's own choice wins; otherwise the first supported device language. */
export function pickLang(saved: string | null, device: readonly string[]): Lang {
  if (saved === "en" || saved === "es") return saved;
  for (const tag of device) {
    const base = tag.toLowerCase().split("-")[0];
    if (base === "en" || base === "es") return base;
  }
  return "en";
}
