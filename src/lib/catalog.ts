import type { DecorItem, Placement } from "./types";

const AMAZON_TAG = process.env.NEXT_PUBLIC_AMAZON_TAG;

/**
 * Pre-curated decor. For the hackathon these are Amazon.in search links so they never 404.
 * Replace `amazonUrl` with exact product (/dp/ASIN) links once you've picked real products.
 */
export const CATALOG: DecorItem[] = [
  {
    id: "star-gold",
    name: "Gold star topper",
    kind: "star",
    color: "#f2b63c",
    price: 299,
    amazonUrl: "https://www.amazon.in/s?k=gold+star+christmas+tree+topper",
    blurb: "Glitter star that sits on the top branch.",
    singleton: true,
  },
  {
    id: "bauble-red",
    name: "Red glass bauble",
    kind: "bauble",
    color: "#c8283f",
    price: 45,
    amazonUrl: "https://www.amazon.in/s?k=red+glass+christmas+baubles+set",
    blurb: "Shatterproof, glossy red. Sold in sets.",
  },
  {
    id: "bauble-gold",
    name: "Gold bauble",
    kind: "bauble",
    color: "#e2a93b",
    price: 45,
    amazonUrl: "https://www.amazon.in/s?k=gold+christmas+baubles+set",
    blurb: "Matte-metallic gold. Sold in sets.",
  },
  {
    id: "bauble-ice",
    name: "Ice-blue bauble",
    kind: "bauble",
    color: "#7fc4e8",
    price: 45,
    amazonUrl: "https://www.amazon.in/s?k=blue+christmas+baubles+set",
    blurb: "Frosted blue, pairs well with silver.",
  },
  {
    id: "bauble-silver",
    name: "Silver bauble",
    kind: "bauble",
    color: "#d5dde2",
    price: 45,
    amazonUrl: "https://www.amazon.in/s?k=silver+christmas+baubles+set",
    blurb: "Mirror silver, catches the lights.",
  },
  {
    id: "lights-warm",
    name: "Warm fairy lights",
    kind: "lights",
    color: "#ffd98a",
    price: 180,
    amazonUrl: "https://www.amazon.in/s?k=warm+white+fairy+lights+christmas+tree",
    blurb: "One string wraps one ring of the tree.",
  },
  {
    id: "candy-cane",
    name: "Candy cane",
    kind: "candycane",
    color: "#c8283f",
    price: 35,
    amazonUrl: "https://www.amazon.in/s?k=candy+cane+christmas+tree+decoration",
    blurb: "Hangs from a branch. Plastic, so it keeps.",
  },
  {
    id: "gift-box",
    name: "Mini gift box",
    kind: "gift",
    color: "#2e7d5b",
    price: 55,
    amazonUrl: "https://www.amazon.in/s?k=mini+gift+box+christmas+tree+ornaments",
    blurb: "Tiny wrapped presents to hang on branches.",
  },
  {
    id: "bell-gold",
    name: "Jingle bell",
    kind: "bell",
    color: "#f2b63c",
    price: 40,
    amazonUrl: "https://www.amazon.in/s?k=gold+jingle+bells+christmas+tree+decoration",
    blurb: "Real metal bells that actually jingle.",
  },
];

export const DECOR_BY_ID: Record<string, DecorItem> = Object.fromEntries(
  CATALOG.map((d) => [d.id, d]),
);

export function decorLink(item: DecorItem): string {
  if (!AMAZON_TAG) return item.amazonUrl;
  const url = new URL(item.amazonUrl);
  url.searchParams.set("tag", AMAZON_TAG);
  return url.toString();
}

export interface CostLine {
  decor: DecorItem;
  qty: number;
  subtotal: number;
}

export function costLines(placements: Placement[]): CostLine[] {
  const counts = new Map<string, number>();
  for (const p of placements) counts.set(p.decorId, (counts.get(p.decorId) ?? 0) + 1);
  return CATALOG.filter((d) => counts.has(d.id)).map((decor) => {
    const qty = counts.get(decor.id)!;
    return { decor, qty, subtotal: qty * decor.price };
  });
}

export function decorTotal(placements: Placement[]): number {
  return costLines(placements).reduce((sum, l) => sum + l.subtotal, 0);
}

export const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
