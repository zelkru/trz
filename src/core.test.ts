import { describe, expect, it } from "vitest";
import { computeCut, outputSize, panelX, totalWidth } from "./geometry";
import { crc32, zip } from "./zip";

const base = { count: 3, ratio: null, bridge: 0, zoom: 1, cx: 0.5, cy: 0.5 };

describe("computeCut", () => {
  it("uses the whole image and never loses more than count - 1 pixels", () => {
    for (const w of [1600, 1601, 1602, 3840]) {
      const c = computeCut(w, 1040, base);
      expect(c.panelH).toBe(1040);
      expect(w - totalWidth(c)).toBeLessThan(3);
    }
  });

  it("makes neighbouring panels touch exactly without a bridge", () => {
    const c = computeCut(1601, 900, base);
    expect(panelX(c, 1)).toBe(panelX(c, 0) + c.panelW);
  });

  it("keeps whole pixels inside the source for every combination", () => {
    for (const [w, h] of [[3840, 1600], [997, 1409], [5000, 333], [4, 3]] as const)
      for (const count of [2, 3, 4])
        for (const ratio of [null, 1, 4 / 5, 3 / 4, 9 / 16])
          for (const bridge of [0, 0.03, 0.08])
            for (const zoom of [1, 1.7, 4])
              for (const at of [0, 0.5, 1]) {
                const c = computeCut(w, h, { count, ratio, bridge, zoom, cx: at, cy: at });
                expect(Object.values(c).every(Number.isInteger)).toBe(true);
                expect(c.x).toBeGreaterThanOrEqual(0);
                expect(c.y).toBeGreaterThanOrEqual(0);
                expect(c.y + c.panelH).toBeLessThanOrEqual(h);
                expect(c.x + totalWidth(c)).toBeLessThanOrEqual(w);
              }
  });

  it("exports a 3840 px long edge in 4K mode", () => {
    const c = computeCut(1920, 800, { ...base, ratio: 4 / 5 });
    expect(outputSize(c, "4k")).toEqual({ w: 3072, h: 3840 });
    for (const zoom of [1.13, 1.5, 2.77]) {
      const z = computeCut(3840, 1600, { ...base, ratio: 4 / 5, zoom });
      expect(outputSize(z, "4k", 4 / 5)).toEqual({ w: 3072, h: 3840 });
    }
    expect(outputSize(c, "native")).toEqual({ w: c.panelW, h: c.panelH });
  });
});

describe("zip", () => {
  it("matches the reference CRC-32", () => {
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
  });

  it("points the end record at the central directory", async () => {
    const blob = zip([{ name: "a.png", data: new Uint8Array([1, 2]) }, { name: "ñ.png", data: new Uint8Array([3]) }]);
    const v = new DataView(await blob.arrayBuffer());
    const end = v.byteLength - 22;
    expect(v.getUint16(end + 10, true)).toBe(2);
    const dir = v.getUint32(end + 16, true);
    expect(v.getUint32(dir, true)).toBe(0x02014b50);
    expect(dir + v.getUint32(end + 12, true)).toBe(end);
  });
});
