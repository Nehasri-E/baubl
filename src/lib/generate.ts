import { radiusAt, TREE_TOP } from "./tree-geometry";
import { DECOR_BY_ID } from "./catalog";
import type { Placement } from "./types";

/** Tiny seeded RNG so generated trees are stable between renders. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A point on the tree's surface at a random height/angle. */
function surfacePoint(rand: () => number, inset = 0.1): [number, number, number] {
  for (let i = 0; i < 20; i++) {
    const y = 0.8 + rand() * (TREE_TOP - 1.1 - 0.8 + 0.3);
    const r = radiusAt(y);
    if (r < 0.15) continue;
    const a = rand() * Math.PI * 2;
    const rr = r + inset;
    return [Math.cos(a) * rr, y, Math.sin(a) * rr];
  }
  return [0, 1, 1.6];
}

/** Build a believable set of placements from a list of decor ids (used for seed designs). */
export function generatePlacements(seed: number, decorIds: string[], count: number): Placement[] {
  const rand = mulberry32(seed);
  const out: Placement[] = [];
  for (let i = 0; i < count; i++) {
    const decorId = decorIds[Math.floor(rand() * decorIds.length)];
    const decor = DECOR_BY_ID[decorId];
    if (!decor || decor.singleton || decor.kind === "lights") continue;
    out.push({
      uid: `gen-${seed}-${i}`,
      decorId,
      position: surfacePoint(rand),
      scale: 1,
      rotation: rand() * Math.PI * 2,
    });
  }
  return out;
}

/* ---------- 2D thumbnails ---------- */

export interface Dot {
  x: number;
  y: number;
  color: string;
  kind: string;
}

export function dotsFromPlacements(placements: Placement[]): Dot[] {
  const dots: Dot[] = [];
  for (const p of placements) {
    const d = DECOR_BY_ID[p.decorId];
    if (!d) continue;
    if (d.kind === "lights") {
      // a garland reads as a row of little bulbs across the tree at that height
      const r = radiusAt(p.position[1]);
      for (let i = -3; i <= 3; i++) {
        dots.push({ x: (i / 3) * r * 0.9, y: p.position[1] + Math.abs(i) * -0.04, color: d.color, kind: "lights" });
      }
    } else {
      dots.push({ x: p.position[0], y: p.position[1], color: d.color, kind: d.kind });
    }
  }
  return dots;
}

export function dotsFromArt(seed: number, palette: string[]): Dot[] {
  const rand = mulberry32(seed);
  const dots: Dot[] = [{ x: 0, y: TREE_TOP + 0.12, color: "#f2b63c", kind: "star" }];
  const n = 26 + Math.floor(rand() * 12);
  for (let i = 0; i < n; i++) {
    const [x, y] = surfacePoint(rand, 0);
    dots.push({ x: x * 0.92, y, color: palette[Math.floor(rand() * palette.length)], kind: "bauble" });
  }
  return dots;
}
