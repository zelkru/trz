import joinIcon from "lucide-static/icons/undo-2.svg?raw";
import cutIcon from "lucide-static/icons/scissors.svg?raw";
import "@fontsource-variable/geist/wght.css";
import "./style.css";
import "./landing.css";
import { createHorizon, type HorizonState } from "./horizon";
import { startI18n, t } from "./i18n";
import { drawSample } from "./sample";

const sky = document.getElementById("sky")!;

function label() {
  const joined = sky.classList.contains("joined");
  document.getElementById("toggle-icon")!.innerHTML = joined ? cutIcon : joinIcon;
  document.getElementById("toggle-label")!.textContent = t(joined ? "makeCut" : "rejoin");
}
// The button's own clicks bubble up here, so the whole picture is one target.
sky.addEventListener("click", () => {
  sky.classList.toggle("joined");
  label();
});
startI18n(label);
label();

const canvas = document.getElementById("horizon") as HTMLCanvasElement;
const still = matchMedia("(prefers-reduced-motion: reduce)");
let pointer: number | null = null;

function state(): HorizonState {
  const dpr = devicePixelRatio || 1;
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  return {
    width: Math.max(1, Math.round(sky.clientWidth * dpr)),
    height: Math.max(1, Math.round(sky.clientHeight * dpr)),
    cell: Math.max(4, Math.round(rem * 0.4 * dpr)),
    pointer,
    still: still.matches,
  };
}

/** Draws in a worker where possible, so the page stays responsive even without a GPU. */
function connect(): ((next: HorizonState) => void) | null {
  if (!canvas.transferControlToOffscreen) return createHorizon(canvas);
  const worker = new Worker(new URL("./horizon.worker.ts", import.meta.url), { type: "module" });
  const giveUp = () => {
    worker.terminate();
    canvas.replaceWith(drawSample());
  };
  worker.addEventListener("message", giveUp);
  worker.addEventListener("error", giveUp);
  const offscreen = canvas.transferControlToOffscreen();
  worker.postMessage(offscreen, [offscreen]);
  return (next) => worker.postMessage(next);
}

const update = connect();
if (update) {
  const send = () => update(state());
  new ResizeObserver(send).observe(sky);
  still.addEventListener("change", send);
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    pointer = e.clientX / innerWidth;
    send();
  });
  document.documentElement.addEventListener("pointerleave", () => {
    pointer = null;
    send();
  });
} else {
  canvas.replaceWith(drawSample());
}
