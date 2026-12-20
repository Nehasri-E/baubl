"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { publicName } from "@/lib/contact";
import { useEffect, useState } from "react";
import { TreeCanvasLazy } from "@/components/playground/tree-canvas-lazy";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { awsMode } from "@/lib/aws-config";
import { readTreeFragment } from "@/lib/tree-link";
import { repo } from "@/lib/repo";
import { toast } from "@/lib/store/toast";
import type { Design } from "@/lib/types";

/** Read-only viewer: opened from a shared link, or by a vendor previewing an order. No tools. */
export function ViewClient({ id }: { id: string }) {
  const { user, ready, openAuth } = useAuth();
  const orderId = useSearchParams().get("order");
  const fromOrder = !!user && orderId && /^[A-Za-z0-9_-]+$/.test(orderId);
  const back = (
    <Link href={fromOrder ? `/orders/${orderId}` : user ? "/profile" : "/"} replace
      className="mb-2 inline-flex items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline">
      <ArrowLeft aria-hidden className="size-4" />
      {fromOrder ? "Back to order" : user ? "Back to profile" : "Back to home"}
    </Link>
  );
  const [design, setDesign] = useState<Design | null | undefined>(undefined);

  useEffect(() => {
    if (!ready) return;
    if (!awsMode && id === "shared") {
      const showTree = () => setDesign(readTreeFragment(window.location.hash));
      showTree();
      window.addEventListener("hashchange", showTree);
      return () => window.removeEventListener("hashchange", showTree);
    }
    let active = true;
    void repo.getDesign(id).then(value => { if (active) setDesign(value); }).catch(error => { if (active) { setDesign(null); toast(error instanceof Error ? error.message : "Could not load tree."); } });
    return () => { active = false; };
  }, [id, ready, user?.id]);

  if (design === undefined) {
    return (
      <div className="night grid h-[calc(100dvh-4rem)] place-items-center text-paper/70">
        <p className="text-sm">Loading tree…</p>
      </div>
    );
  }
  if (design === null) {
    return (
      <div className="night grid h-[calc(100dvh-4rem)] place-items-center px-6 text-center">
        <div>
          {back}
          <h1 className="text-3xl">We can&apos;t find that tree</h1>
          <p className="mt-2 text-sm text-paper/70">The link may be wrong, or the tree was deleted.</p>
          <Link href="/playground" className="mt-5 inline-block">
            <Button variant="gold">Design your own</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="night relative h-[calc(100dvh-4rem)] overflow-hidden">
      <TreeCanvasLazy placements={design.placements} autoRotate />

      <div className="sticker absolute left-3 top-3 z-10 max-w-[calc(100%-1.5rem)] px-4 py-3 text-ink md:left-5 md:top-5">
        {back}
        <h1 className="truncate text-2xl">{design.name}</h1>
        <p className="text-sm text-ink-soft">{design.ownerName ? "by " + publicName(design.ownerName) : "Shared tree"}</p>
      </div>

      {ready && !user && (
        <div className="sticker absolute inset-x-3 bottom-3 z-10 flex flex-col items-start gap-3 p-4 text-ink md:inset-x-auto md:bottom-5 md:right-5 md:w-80">
          <p className="text-sm">
            Like it? Sign in to design your own tree and send it to a vendor.
          </p>
          <div className="flex gap-2">
            <Button variant="primary" onClick={() => openAuth("Sign in to design and save your own tree.")}>
              Sign in
            </Button>
            <Link href="/playground">
              <Button>Try the playground</Button>
            </Link>
          </div>
        </div>
      )}
      {ready && user && (
        <Link href="/playground" className="absolute bottom-5 right-3 z-10 md:right-5">
          <Button variant="gold">Design your own tree</Button>
        </Link>
      )}
      <p className="pointer-events-none absolute bottom-5 left-5 z-0 hidden text-xs text-paper/60 md:block">
        Drag to look around. Scroll to zoom.
      </p>
    </div>
  );
}
