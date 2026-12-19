import { generatePlacements } from "./generate";
import { TOPPER_POSITION } from "./tree-geometry";
import type { Placement } from "./types";

const fixed = (decorId: string, y: number): Placement => ({
  uid: `demo-${decorId}-${y}`,
  decorId,
  position: [0, y, 0],
  scale: 1,
  rotation: 0,
});

/** The decorated tree shown on the landing page. */
export function demoPlacements(): Placement[] {
  return [
    { ...fixed("star-gold", TOPPER_POSITION[1]), position: TOPPER_POSITION },
    fixed("lights-warm", 1.15),
    fixed("lights-warm", 2.15),
    fixed("lights-warm", 3.05),
    ...generatePlacements(5, ["bauble-red", "bauble-gold", "bauble-ice", "bauble-silver", "bell-gold", "candy-cane", "gift-box"], 46),
  ];
}
