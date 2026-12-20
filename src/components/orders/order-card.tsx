"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { TreeThumb } from "@/components/playground/tree-thumb";
import { inr } from "@/lib/catalog";
import { shortDate } from "@/lib/format";
import { dotsFromPlacements } from "@/lib/generate";
import { nextAction, suggestedQuote } from "@/lib/orders";
import { repo } from "@/lib/repo";
import type { Design, Order } from "@/lib/types";
import { StatusPill } from "./status-pill";

export function OrderCard({ order, viewer }: { order: Order; viewer: "CUSTOMER" | "VENDOR" }) {
  const [design, setDesign] = useState<Design | null>(null);
  useEffect(() => {
    void repo.getDesign(order.designId).then(setDesign).catch(() => setDesign(null));
  }, [order.designId]);

  const action = nextAction(order, viewer);
  const price = order.quote ?? suggestedQuote(order);

  return (
    <Link
      href={`/orders/${order.id}`}
      className="sticker group flex overflow-hidden transition-transform duration-100 hover:-translate-y-0.5"
    >
      <div className="w-28 shrink-0 border-r-2 border-ink">
        {design ? <TreeThumb dots={dotsFromPlacements(design.placements)} /> : <div className="h-full bg-ink/10" />}
      </div>
      <div className="min-w-0 flex-1 p-3">
        <p className="truncate font-semibold group-hover:text-berry">{order.designName}</p>
        <p className="truncate text-sm text-ink-soft">
          {viewer === "CUSTOMER" ? order.vendorName : order.customerName} · {shortDate(order.createdAt)}
        </p>
        <p className="mt-1 text-sm">
          {order.quote ? "Quote" : "Estimate"} <span className="font-semibold">{inr(price)}</span>
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <StatusPill status={order.status} />
          {action && <span className="text-xs font-semibold text-berry">{action}</span>}
        </div>
      </div>
    </Link>
  );
}
