"use client";

import { Trash2 } from "lucide-react";
import Link from "next/link";
import { TreeThumb } from "@/components/playground/tree-thumb";
import { decorTotal, inr } from "@/lib/catalog";
import { shortDate } from "@/lib/format";
import { dotsFromPlacements } from "@/lib/generate";
import type { Design } from "@/lib/types";

/** Drafts open the editor; finalised designs open the summary. */
export function DesignCard({ design, onDelete }: { design: Design; onDelete?: (d: Design) => void }) {
  const href = design.status === "DRAFT" ? `/playground?draft=${design.id}` : `/design/${design.id}`;
  return (
    <li className="sticker group relative overflow-hidden transition-transform duration-100 hover:-translate-y-0.5">
      <Link href={href} className="block focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-berry">
        <div className="aspect-[4/3] border-b-2 border-ink">
          <TreeThumb dots={dotsFromPlacements(design.placements)} />
        </div>
        <div className="p-3">
          <p className="truncate font-semibold group-hover:text-berry">{design.name}</p>
          <p className="text-sm text-ink-soft">
            {design.placements.length} pieces · about {inr(decorTotal(design.placements))} · {shortDate(design.updatedAt)}
          </p>
        </div>
      </Link>
      {onDelete && design.status === "DRAFT" && (
        <button
          type="button"
          onClick={() => onDelete(design)}
          aria-label={`Delete ${design.name}`}
          className="absolute right-2 top-2 grid size-8 place-items-center rounded-full border-2 border-ink bg-paper hover:bg-berry hover:text-paper"
        >
          <Trash2 className="size-4" aria-hidden />
        </button>
      )}
    </li>
  );
}
