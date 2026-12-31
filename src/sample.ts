/** Original demo picture: a halftone horizon whose arc crosses every cut. */
export function drawSample(w = 3840, h = 1600): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#050505";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#fff";
  const step = 16, radius = 2500, cx = w * 0.56, cy = h * 0.42 + radius;
  for (let row = 0; row * step < h; row++) {
    for (let col = 0; col <= w / step; col++) {
      const x = col * step + (row % 2 ? step / 2 : 0), y = row * step + step / 2;
      const d = Math.hypot(x - cx, y - cy) - radius;
      const along = Math.exp(-(((x - cx) / (w * 0.36)) ** 2));
      const light = d >= 0 ? Math.exp(-d / 210) * along : Math.exp(d / 26) * along + 0.05 * Math.exp(d / 600);
      const r = Math.sqrt(light) * step * 0.6;
      if (r < 0.7) continue;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return canvas;
}
