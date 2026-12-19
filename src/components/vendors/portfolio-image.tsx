import { dotsFromArt } from "@/lib/generate";
import type { PortfolioItem } from "@/lib/types";
import { TreeThumb } from "../playground/tree-thumb";

/** A vendor's work: their uploaded photo if there is one, otherwise the generated illustration. */
export function PortfolioImage({ item, className }: { item: PortfolioItem; className?: string }) {
  if (item.imageUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={item.imageUrl} alt={item.caption} className={className ?? "h-full w-full object-cover"} />;
  }
  if (item.art) return <TreeThumb dots={dotsFromArt(item.art.seed, item.art.palette)} className={className} />;
  return <div className="h-full w-full bg-ink/10" />;
}
