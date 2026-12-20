import { DECOR_BY_ID } from "./catalog";
import type { Design, Placement } from "./types";

// Local designs have no shared database. A URL fragment carries only a public snapshot.
export function treeFragment(design: Design) {
  if (design.status !== "FINALISED") throw new Error("Finalise this tree before sharing.");
  const items = design.placements.map(p => [p.decorId, ...p.position, p.scale, p.rotation]);
  return "#tree=" + encodeURIComponent(JSON.stringify([design.name, items]));
}

export function readTreeFragment(hash: string): Design | null {
  if (!hash.startsWith("#tree=") || hash.length > 60000) return null;
  try {
    const [name, items] = JSON.parse(decodeURIComponent(hash.slice(6)));
    if (typeof name !== "string" || !name.trim() || name.length > 100 ||
        !Array.isArray(items) || !items.length || items.length > 161) return null;
    const placements: Placement[] = [];
    for (const item of items) {
      if (!Array.isArray(item) || item.length !== 6) return null;
      const [decorId, x, y, z, scale, rotation] = item;
      if (typeof decorId !== "string" || !Object.hasOwn(DECOR_BY_ID, decorId) ||
          !item.slice(1).every(n => Number.isFinite(n) && Math.abs(n) <= 10) ||
          scale <= 0 || scale > 2) return null;
      placements.push({ uid: String(placements.length), decorId, position: [x,y,z], scale, rotation });
    }
    return { id: "shared", name, ownerId: "", ownerName: "", status: "FINALISED",
      placements, createdAt: "", updatedAt: "" };
  } catch { return null; }
}
