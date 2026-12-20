"use client";

import { useEffect, useState } from "react";
import { getPortfolioImageUrl } from "@/lib/image";
import { dotsFromArt } from "@/lib/generate";
import type { PortfolioItem } from "@/lib/types";
import { TreeThumb } from "../playground/tree-thumb";

/** A vendor's work: their uploaded photo if there is one, otherwise the generated illustration. */
export function PortfolioImage({ item, className }: { item: PortfolioItem; className?: string }) {
  const [remote, setRemote] = useState<{ path: string; url: string } | null>(null);
  useEffect(() => {
    let active = true;
    const path = item.storagePath;
    if (!path) return;
    async function refresh() {
      try { const url = await getPortfolioImageUrl(path!); if (active) setRemote({ path: path!, url }); }
      catch { if (active) setRemote(null); }
    }
    void refresh();
    const timer = setInterval(refresh, 12 * 60 * 1000);
    return () => { active = false; clearInterval(timer); };
  }, [item.storagePath]);
  const url = item.imageUrl ?? (remote?.path === item.storagePath ? remote?.url : undefined);
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt={item.caption} className={className ?? "h-full w-full object-cover"} />;
  }
  if (item.art) return <TreeThumb dots={dotsFromArt(item.art.seed, item.art.palette)} className={className} />;
  return <div className="h-full w-full bg-ink/10" />;
}
