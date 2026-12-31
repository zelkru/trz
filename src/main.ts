import "@fontsource-variable/geist/wght.css";
import "@fontsource-variable/geist-mono/wght.css";
import "./style.css";
import { computeCut, cutCenter, outputSize, panelX, type Cut } from "./geometry";
import userIcon from "lucide-static/icons/user-round.svg?raw";
import replyIcon from "lucide-static/icons/message-circle.svg?raw";
import repostIcon from "lucide-static/icons/repeat-2.svg?raw";
import likeIcon from "lucide-static/icons/heart.svg?raw";
import shareIcon from "lucide-static/icons/share.svg?raw";
import viewsIcon from "lucide-static/icons/chart-no-axes-column.svg?raw";
import openIcon from "lucide-static/icons/image-plus.svg?raw";
import downloadIcon from "lucide-static/icons/download.svg?raw";
import { compact, decimal, startI18n, t } from "./i18n";
import { drawSample } from "./sample";
import { zip } from "./zip";

type View = "cut" | "post";
interface Source { image: CanvasImageSource; w: number; h: number; name: string }

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const stage = $("stage"), strip = $("strip"), statusEl = $("status");
const form = $<HTMLFormElement>("controls");
const allButton = $<HTMLButtonElement>("all"), shareButton = $<HTMLButtonElement>("share");

// Sample figures: the post is a mock-up, not real activity.
const ACTIONS: [icon: string, count?: number][] = [
  [replyIcon, 27], [repostIcon, 184], [likeIcon, 1930], [viewsIcon, 46200], [shareIcon],
];

let source: Source | null = null;
let view: View = "cut";
let center = { cx: 0.5, cy: 0.5 };
let cut: Cut;
let cssPanelW = 0;
let loadId = 0;

function settings() {
  const d = new FormData(form);
  return {
    count: Number(d.get("count")),
    ratio: Number(d.get("ratio")) || null,
    zoom: Number(d.get("zoom")),
    bridge: 0,
    size: d.get("size") as "native" | "4k",
    format: d.get("format") as "png" | "jpg",
  };
}

/** Draws one panel. The whole image is drawn and clipped by the canvas, so
 *  resampling reads real pixels across the seam and neighbours still match. */
function drawPanel(canvas: HTMLCanvasElement, src: Source, c: Cut, i: number, w: number, h: number, matte = false) {
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error(t("noCanvas"));
  ctx.clearRect(0, 0, w, h);
  if (matte) {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, w, h);
  }
  const sx = w / c.panelW, sy = h / c.panelH;
  ctx.imageSmoothingEnabled = sx !== 1 || sy !== 1;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(src.image, -panelX(c, i) * sx, -c.y * sy, src.w * sx, src.h * sy);
}

function buildParts(count: number) {
  if (strip.childElementCount === count) return;
  strip.replaceChildren(
    ...Array.from({ length: count }, (_, i) => {
      const part = document.createElement("figure");
      part.className = "part";
      const canvas = document.createElement("canvas");
      canvas.setAttribute("role", "img");
      const button = document.createElement("button");
      button.type = "button";
      button.innerHTML = `<b>${i + 1}</b><span class="get">${downloadIcon}<span></span></span><span class="dim"></span>`;
      button.addEventListener("click", () => run(async () => {
        const f = (await renderFiles([i]))[0]!;
        save(f, f.name);
        return t("partDone", { i: i + 1, size: mb(f.size) });
      }));
      part.append(canvas, button);
      return part;
    }),
  );
}

function render() {
  if (!source) return;
  const s = settings();
  cut = computeCut(source.w, source.h, { ...s, ...center });
  buildParts(s.count);

  const post = $("post");
  const style = getComputedStyle(post);
  const room = post.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  const maxH = Math.max(180, innerHeight * (view === "post" ? 0.5 : 0.66));
  const ratio = cut.panelW / cut.panelH;
  const n = s.count;
  const gap = view === "post" ? 8 : 10;
  const w = Math.min((room - (n - 1) * gap) / n, maxH * ratio);
  const h = w / ratio;
  cssPanelW = w;
  strip.style.gap = `${gap}px`;
  strip.tabIndex = view === "cut" ? 0 : -1;

  const out = outputSize(cut, s.size, s.ratio);
  const dpr = devicePixelRatio || 1;
  [...strip.children].forEach((el, i) => {
    const part = el as HTMLElement;
    const canvas = part.querySelector("canvas")!;
    part.style.width = canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    part.style.setProperty("--join", `${((n - 1) / 2 - i) * gap}px`);
    // Preview at the real density of the screen, never beyond the source pixels.
    const scale = Math.min(1, (w * dpr) / cut.panelW);
    drawPanel(canvas, source!, cut, i, Math.max(1, Math.round(cut.panelW * scale)), Math.max(1, Math.round(cut.panelH * scale)));
    canvas.setAttribute("aria-label", t("partLabel", { i: i + 1, n }));
    part.querySelector("button")!.setAttribute("aria-label", t("downloadPart", { i: i + 1 }));
    part.querySelector(".get span")!.textContent = t("download");
    part.querySelector(".dim")!.textContent = w > 230 ? `${out.w} × ${out.h}` : "";
  });

  $("post-text").textContent = t("postText", { n });
  $("post-actions").innerHTML = ACTIONS.map(([icon, count]) => `<span>${icon}${count ? compact(count) : ""}</span>`).join("");
  const enlarge = out.w / cut.panelW;
  $("source").textContent = `${source.w} × ${source.h}` + (enlarge > 1.01 ? `, ${t("enlarged", { x: decimal(enlarge) })}` : "");
  $("source").title = source.name;
  $("zoom-out").textContent = `${decimal(s.zoom)}×`;
}

let frame = 0;
const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(render); };

function setSource(next: Source) {
  if (source && "close" in source.image) (source.image as ImageBitmap).close();
  source = next;
  center = { cx: 0.5, cy: 0.5 };
  (form.elements.namedItem("zoom") as HTMLInputElement).value = "1";
  document.body.classList.remove("empty");
  strip.classList.add("joined");
  render();
  // Show the picture whole for a beat, then let the cuts open.
  setTimeout(() => strip.classList.remove("joined"), 350);
}

async function loadFile(file: File | null | undefined) {
  if (!file) return;
  const id = ++loadId;
  say(t("opening"));
  try {
    const image = await createImageBitmap(file);
    if (id !== loadId) return image.close();
    if (image.width < 5) {
      image.close();
      throw new Error("narrow");
    }
    setSource({ image, w: image.width, h: image.height, name: file.name || `${t("fallbackName")}.png` });
    say("");
  } catch {
    if (id === loadId) say(t("badFile"), true);
  }
}

async function renderFiles(indices?: number[]): Promise<File[]> {
  if (!source) return [];
  const src = source, c = cut, s = settings();
  const { w, h } = outputSize(c, s.size, s.ratio);
  const type = s.format === "png" ? "image/png" : "image/jpeg";
  const stem = src.name.replace(/\.[^.]+$/, "") || t("fallbackName");
  const canvas = document.createElement("canvas");
  const files: File[] = [];
  for (const i of indices ?? Array.from({ length: c.count }, (_, k) => k)) {
    drawPanel(canvas, src, c, i, w, h, s.format === "jpg");
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, type, 0.95));
    if (!blob) throw new Error(t("tooBig"));
    files.push(new File([blob], `${stem}-${i + 1}.${s.format}`, { type }));
  }
  canvas.width = canvas.height = 0;
  return files;
}

function save(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}

const mb = (n: number) => `${decimal(n / 1e6)} MB`;
function say(text: string, error = false) {
  statusEl.textContent = text;
  statusEl.classList.toggle("error", error);
}

async function run(job: () => Promise<string>) {
  if (!source || allButton.disabled) return;
  const buttons = [allButton, shareButton];
  buttons.forEach((b) => (b.disabled = true));
  say(t("preparing"));
  try {
    say(await job());
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") say("");
    else say(e instanceof Error ? e.message : t("failed"), true);
  } finally {
    buttons.forEach((b) => (b.disabled = false));
  }
}

const sizeNote = (files: File[]) => {
  const largest = Math.max(...files.map((f) => f.size));
  return largest > 5e6 && settings().format === "png" ? ` ${t("heavy", { size: mb(largest) })}` : "";
};

allButton.addEventListener("click", () => run(async () => {
  const files = await renderFiles();
  const data = await Promise.all(files.map(async (f) => ({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) })));
  const archive = zip(data);
  save(archive, `${files[0]!.name.replace(/-1\.\w+$/, "")}-${t("zipSuffix")}.zip`);
  return t("done", { n: files.length, size: mb(archive.size) }) + sizeNote(files);
}));

if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [new File(["x"], "x.png", { type: "image/png" })] })) {
  shareButton.hidden = false;
  shareButton.addEventListener("click", () => run(async () => {
    await navigator.share({ files: await renderFiles() });
    return "";
  }));
}

form.addEventListener("input", schedule);
form.addEventListener("submit", (e) => e.preventDefault());
$("view").addEventListener("change", (e) => {
  view = (e.target as HTMLInputElement).value as View;
  stage.dataset.view = view;
  render();
  strip.scrollLeft = 0;
});

$<HTMLInputElement>("file").addEventListener("change", (e) => {
  const input = e.target as HTMLInputElement;
  void loadFile(input.files?.[0]);
  input.value = "";
});
addEventListener("paste", (e) => {
  const file = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith("image/"));
  if (file) void loadFile(file);
});
addEventListener("dragover", (e) => {
  if (!e.dataTransfer?.types.includes("Files")) return;
  e.preventDefault();
  document.body.classList.add("dropping");
});
addEventListener("dragleave", (e) => { if (!e.relatedTarget) document.body.classList.remove("dropping"); });
addEventListener("drop", (e) => {
  e.preventDefault();
  document.body.classList.remove("dropping");
  void loadFile(e.dataTransfer?.files[0]);
});

function pan(dx: number, dy: number) {
  if (!source) return;
  const from = cutCenter(cut, source.w, source.h);
  const next = { cx: from.cx - dx / source.w, cy: from.cy - dy / source.h };
  // Clamp through the cut itself so reversing direction responds at once.
  center = cutCenter(computeCut(source.w, source.h, { ...settings(), ...next }), source.w, source.h);
  render();
}

let drag: { x: number; y: number } | null = null;
strip.addEventListener("pointerdown", (e) => {
  if (view !== "cut" || e.button !== 0 || !(e.target instanceof HTMLCanvasElement)) return;
  drag = { x: e.clientX, y: e.clientY };
  strip.setPointerCapture(e.pointerId);
  strip.classList.add("dragging");
});
strip.addEventListener("pointermove", (e) => {
  if (!drag) return;
  const k = cut.panelW / cssPanelW;
  const dx = Math.round((e.clientX - drag.x) * k), dy = Math.round((e.clientY - drag.y) * k);
  if (!dx && !dy) return;
  drag = { x: drag.x + dx / k, y: drag.y + dy / k };
  pan(dx, dy);
});
const endDrag = () => { drag = null; strip.classList.remove("dragging"); };
strip.addEventListener("pointerup", endDrag);
strip.addEventListener("pointercancel", endDrag);

strip.addEventListener("keydown", (e) => {
  if (e.target !== strip) return;
  const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (!dir) return;
  if (view === "cut") {
    e.preventDefault();
    const step = e.shiftKey ? 50 : 5;
    pan(-dir[0]! * step, -dir[1]! * step);
  }
});

$("avatar").innerHTML = userIcon;
new ResizeObserver(schedule).observe(stage);
addEventListener("resize", schedule);
const ICONS: Record<string, string> = { open: openIcon, share: shareIcon, download: downloadIcon };
for (const el of document.querySelectorAll<HTMLElement>("[data-icon]")) el.innerHTML = ICONS[el.dataset.icon!]!;

$("pick").addEventListener("click", () => $("file").click());
$("sample").addEventListener("click", () => {
  loadId++;
  say("");
  setSource({ image: drawSample(), w: 3840, h: 1600, name: "horizon.png" });
});

const startNote = () => {
  $("pick-note").textContent = t(matchMedia("(pointer: coarse)").matches ? "startTouch" : "startNote");
};
startI18n(() => { say(""); render(); startNote(); });
startNote();
