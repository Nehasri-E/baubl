import type { PortfolioItem, Vendor } from "./types";

type Portfolio = Pick<Vendor, "portfolio" | "portfolioUnavailable">;

function isItem(value: unknown): value is PortfolioItem {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<PortfolioItem>;
  return typeof item.id === "string" && typeof item.caption === "string"
    && (item.storagePath == null || typeof item.storagePath === "string")
    && (item.imageUrl == null || typeof item.imageUrl === "string")
    && (item.art == null || (Number.isFinite(item.art.seed) && Array.isArray(item.art.palette)
      && item.art.palette.every(color => typeof color === "string")));
}

export function readPortfolio(value: unknown): Portfolio {
  // AppSync AWSJSON can wrap an already stringified DynamoDB portfolio in another JSON string.
  try {
    for (let layer = 0; layer < 2 && typeof value === "string"; layer++) {
      value = JSON.parse(value);
    }
    if (value == null) return { portfolio: [] };
    if (Array.isArray(value) && value.every(isItem)) return { portfolio: value };
  } catch {
    // A broken optional portfolio must not hide the whole directory or vendor account.
  }
  return { portfolio: [], portfolioUnavailable: true };
}

// Never write a display fallback over the original data during a business details edit.
export function portfolioUpdate({ portfolio, portfolioUnavailable }: Portfolio) {
  return portfolioUnavailable ? {} : { portfolio: JSON.stringify(portfolio) };
}
