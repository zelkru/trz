const VERTEX = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";

/** Halftone horizon: light is sampled once per dot, then drawn as an antialiased circle. */
const FRAGMENT = `
precision highp float;
uniform vec2 size;   // device pixels
uniform float cell;  // dot spacing, device pixels
uniform float sun;   // light position, 0..1 across
uniform float glow;

float light(vec2 q) {
  // Limited by width too, so on tall screens it stays a horizon.
  float sag = min(size.y * .2, size.x * .13), half_w = size.x * .5;
  float r = (half_w * half_w + sag * sag) / (2. * sag);
  float d = distance(q, vec2(half_w, size.y * .4 + r)) - r;
  float along = exp(-pow((q.x / size.x - sun) / .36, 2.));
  float reach = min(size.y * .15, size.x * .2) * glow;
  if (d >= 0.) return exp(-d / reach) * along;
  return exp(d / (size.y * .016)) * along + .035 * exp(d / (size.y * .5));
}
void main() {
  vec2 px = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  float c = 0.;
  float base = floor(px.y / cell);
  for (float k = -1.; k <= 1.; k++) {
    float row = base + k;
    float shift = mod(row, 2.) * .5;
    vec2 dot_at = vec2((floor(px.x / cell - shift) + .5 + shift) * cell, (row + .5) * cell);
    float radius = sqrt(light(dot_at)) * cell * .6;
    c = max(c, clamp(radius - distance(px, dot_at) + .5, 0., 1.) * smoothstep(.2, .9, radius));
  }
  gl_FragColor = vec4(vec3(.012 + c * .988), 1.);
}`;

export interface HorizonState {
  /** Canvas size in device pixels. */
  width: number;
  height: number;
  /** Dot spacing in whole device pixels, which keeps the grid free of moiré. */
  cell: number;
  /** Pointer position across the window, 0..1, or null to let the light drift. */
  pointer: number | null;
  /** True when the visitor prefers reduced motion. */
  still: boolean;
}

/** Draws the horizon on a page or worker canvas. Returns null when WebGL is not available. */
export function createHorizon(canvas: HTMLCanvasElement | OffscreenCanvas) {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" }) as WebGLRenderingContext | null;
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const u = { size: at("size"), cell: at("cell"), sun: at("sun"), glow: at("glow") };

  let state: HorizonState = { width: 1, height: 1, cell: 6, pointer: null, still: false };
  let sun = 0.5;
  let running = false;

  const draw = (time: number) => {
    const t = state.still ? 0 : time / 1000;
    if (state.still) sun = 0.5;
    else sun += ((state.pointer ?? 0.5 + 0.24 * Math.sin(t * 0.22)) - sun) * 0.04;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.size, canvas.width, canvas.height);
    gl.uniform1f(u.cell, state.cell);
    gl.uniform1f(u.sun, sun);
    gl.uniform1f(u.glow, 1 + 0.12 * Math.sin(t * 0.5));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const loop = (time: number) => {
    running = !state.still;
    if (!running) return;
    draw(time);
    requestAnimationFrame(loop);
  };

  return (next: HorizonState) => {
    const redraw = next.width !== canvas.width || next.height !== canvas.height || next.cell !== state.cell || next.still !== state.still;
    state = next;
    if (redraw) {
      canvas.width = next.width;
      canvas.height = next.height;
      draw(performance.now());
    }
    if (!running && !next.still) {
      running = true;
      requestAnimationFrame(loop);
    }
  };
}
