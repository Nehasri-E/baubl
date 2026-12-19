import type { Vec3 } from "./types";

/** The tree is three stacked cones. Shared by the 3D scene, ghost preview and 2D thumbnails. */
export interface Tier {
  radius: number;
  height: number;
  base: number;
}

export const TIERS: Tier[] = [
  { radius: 1.55, height: 1.7, base: 0.5 },
  { radius: 1.2, height: 1.55, base: 1.55 },
  { radius: 0.85, height: 1.4, base: 2.55 },
];

export const TREE_TOP = TIERS[2].base + TIERS[2].height; // 3.95
export const TOPPER_POSITION: Vec3 = [0, TREE_TOP + 0.12, 0];
export const TREE_CENTER_Y = 2.1;

/** Radius of the tree's silhouette at height y (0 when outside any tier). */
export function radiusAt(y: number): number {
  let r = 0;
  for (const t of TIERS) {
    if (y >= t.base && y <= t.base + t.height) {
      r = Math.max(r, t.radius * (1 - (y - t.base) / t.height));
    }
  }
  return r;
}

export const LIGHTS_MIN_Y = 0.75;
export const LIGHTS_MAX_Y = 3.6;
