"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { VendorCard } from "@/components/vendors/vendor-card";
import { Button } from "@/components/ui/button";
import { repo } from "@/lib/repo";
import type { Design, Vendor } from "@/lib/types";

export function VendorsClient() {
  const designId = useSearchParams().get("design");
  const [vendors, setVendors] = useState<Vendor[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [design, setDesign] = useState<Design | null>(null);

  useEffect(() => {
    let active = true;
    void repo.listVendors().then(rows => {
      if (active) setVendors(rows);
    }).catch(() => {
      if (active) setFailed(true);
    });
    return () => { active = false; };
  }, [attempt]);
  useEffect(() => {
    if (designId) void repo.getDesign(designId).then(setDesign).catch(() => setDesign(null));
    else setDesign(null);
  }, [designId]);

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="text-4xl md:text-5xl">Vendors</h1>
      <p className="mt-3 max-w-prose text-ink-soft">
        {design
          ? `Pick who should build “${design.name}”. They'll review the design and send you a price. You decide whether to go ahead.`
          : "Local makers who will build your tree and deliver it. Browse their work, then send them a finalised design for a quote."}
      </p>
      {design && (
        <p className="mt-2 text-sm">
          <Link href={`/design/${design.id}`} className="font-semibold underline underline-offset-4 hover:text-berry">
            Back to {design.name}
          </Link>
        </p>
      )}

      {failed ? (
        <div role="alert" className="mt-8">
          <p>We couldn’t load the vendors.</p>
          <Button className="mt-3" onClick={() => { setFailed(false); setAttempt(n => n + 1); }}>Try again</Button>
        </div>
      ) : vendors === null ? (
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {[0, 1].map((i) => (
            <div key={i} className="h-72 animate-pulse rounded-2xl bg-ink/10" />
          ))}
        </div>
      ) : vendors.length === 0 ? (
        <p role="status" className="mt-8">No vendors have published a profile yet.</p>
      ) : (
        <ul className="mt-8 grid gap-6 md:grid-cols-2">
          {vendors.map((v) => (
            <li key={v.id}>
              <VendorCard vendor={v} designId={designId} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
