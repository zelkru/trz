export interface CutOptions {
  /** Number of panels. */
  count: number;
  /** Panel width / height, or null to use the whole image. */
  ratio: number | null;
  /** Hidden strip between panels, as a fraction of the panel width. */
  bridge: number;
  /** 1 fits the largest possible crop; higher values tighten it. */
  zoom: number;
  /** Crop center, 0..1 on each axis of the source. */
  cx: number;
  cy: number;
}

/** Every value is a whole number of source pixels, so native exports are never resampled. */
export interface Cut {
  x: number;
  y: number;
  panelW: number;
  panelH: number;
  gap: number;
  count: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function computeCut(srcW: number, srcH: number, o: CutOptions): Cut {
  const units = o.count + (o.count - 1) * o.bridge;
  const aspect = o.ratio === null ? srcW / srcH : units * o.ratio;
  const cropW = Math.min(srcW, srcH * aspect) / o.zoom;

  const panelW = Math.max(1, Math.floor(cropW / units + 1e-6));
  const free = srcW - o.count * panelW;
  const gap = o.count > 1 ? clamp(Math.round(panelW * o.bridge), 0, Math.floor(free / (o.count - 1))) : 0;
  const panelH = clamp(Math.round(o.ratio === null ? cropW / aspect : panelW / o.ratio), 1, srcH);

  const total = totalWidth({ panelW, gap, count: o.count });
  return {
    x: clamp(Math.round(o.cx * srcW - total / 2), 0, Math.max(0, srcW - total)),
    y: clamp(Math.round(o.cy * srcH - panelH / 2), 0, srcH - panelH),
    panelW,
    panelH,
    gap,
    count: o.count,
  };
}

export const totalWidth = (c: Pick<Cut, "panelW" | "gap" | "count">) =>
  c.count * c.panelW + (c.count - 1) * c.gap;

export const panelX = (c: Cut, i: number) => c.x + i * (c.panelW + c.gap);

/** Center that corresponds to a cut, used to stop drags from overshooting the edge. */
export const cutCenter = (c: Cut, srcW: number, srcH: number) => ({
  cx: (c.x + totalWidth(c) / 2) / srcW,
  cy: (c.y + c.panelH / 2) / srcH,
});

export const LONG_EDGE_4K = 3840;

/** In 4K the chosen ratio sets the size, so rounding in the crop never shifts it by a pixel. */
export function outputSize(c: Cut, mode: "native" | "4k", ratio: number | null = null) {
  if (mode === "native") return { w: c.panelW, h: c.panelH };
  const r = ratio ?? c.panelW / c.panelH;
  return {
    w: Math.max(1, Math.round(LONG_EDGE_4K * Math.min(1, r))),
    h: Math.max(1, Math.round(LONG_EDGE_4K / Math.max(1, r))),
  };
}
