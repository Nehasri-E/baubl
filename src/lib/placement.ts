import { DECOR_BY_ID } from "./catalog";
import { LIGHTS_MAX_Y, LIGHTS_MIN_Y, TOPPER_POSITION } from "./tree-geometry";
import type { DecorItem, Vec3 } from "./types";

/** How far off the surface each kind sits (bauble centres need more room than hanging items). */
const OFFSET: Record<DecorItem["kind"], number> = {
  star: 0,
  lights: 0,
  bauble: 0.16,
  candycane: 0.05,
  gift: 0.05,
  bell: 0.05,
};

/** Where a decoration lands given a surface hit (point + outward normal). */
export function placementFor(decorId: string, point: Vec3, normal: Vec3): Vec3 {
  const decor = DECOR_BY_ID[decorId];
  if (!decor) return point;
  if (decor.kind === "star") return TOPPER_POSITION;
  if (decor.kind === "lights") {
    return [0, Math.min(LIGHTS_MAX_Y, Math.max(LIGHTS_MIN_Y, point[1])), 0];
  }
  const o = OFFSET[decor.kind];
  return [point[0] + normal[0] * o, point[1] + normal[1] * o, point[2] + normal[2] * o];
}
