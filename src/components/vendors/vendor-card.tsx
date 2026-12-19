import { MapPin, Timer } from "lucide-react";
import Link from "next/link";
import { MagicCard } from "@/components/magicui/magic-card";
import { inr } from "@/lib/catalog";
import type { Vendor } from "@/lib/types";
import { PortfolioImage } from "./portfolio-image";

export function VendorCard({ vendor, designId }: { vendor: Vendor; designId?: string | null }) {
  const href = `/vendors/${vendor.id}${designId ? `?design=${designId}` : ""}`;
  return (
    <Link href={href} className="group block rounded-[14px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-berry">
      <div className="sticker overflow-hidden transition-transform duration-100 group-hover:-translate-y-0.5 [--color-background:var(--color-paper)]">
      <MagicCard
        className="!rounded-none !border-0"
        gradientColor="#f2b63c40"
        gradientFrom="#f2b63c"
        gradientTo="#c8283f"
      >
        <div className="grid grid-cols-3 gap-px border-b-2 border-ink bg-ink">
          {[0, 1, 2].map((i) => {
            const item = vendor.portfolio[i];
            return (
              <div key={i} className="aspect-square overflow-hidden bg-frost">
                {item ? <PortfolioImage item={item} /> : null}
              </div>
            );
          })}
        </div>
        <div className="p-4">
          <h2 className="text-2xl group-hover:text-berry">{vendor.name}</h2>
          <p className="mt-1 text-sm text-ink-soft">{vendor.tagline}</p>
          <dl className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm">
            <div className="flex items-center gap-1.5">
              <MapPin className="size-4" aria-hidden />
              <dt className="sr-only">City</dt>
              <dd>{vendor.city}</dd>
            </div>
            <div className="flex items-center gap-1.5">
              <Timer className="size-4" aria-hidden />
              <dt className="sr-only">Turnaround</dt>
              <dd>{vendor.turnaroundDays} days</dd>
            </div>
            <div>
              <dt className="inline text-ink-soft">Making charge </dt>
              <dd className="inline font-semibold">{inr(vendor.makingCharge)}</dd>
            </div>
          </dl>
        </div>
      </MagicCard>
      </div>
    </Link>
  );
}
