"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Particles } from "@/components/magicui/particles";
import { TreeCanvasLazy } from "@/components/playground/tree-canvas-lazy";
import { demoPlacements } from "@/lib/demo-tree";
import { siteConfig } from "@/lib/config";

/**
 * The one loud thing on the site: the product name at billboard size with a live, slowly
 * turning tree standing in front of it. Everything else stays quiet.
 */
export function Hero() {
  const placements = useMemo(() => demoPlacements(), []);
  return (
    <section
      className="night relative isolate overflow-hidden"
      style={{ height: "min(78dvh, 46rem)", minHeight: "30rem" }}
    >
      <h1
        aria-label={siteConfig.name}
        className="absolute inset-x-0 top-[6%] z-0 select-none text-center font-display leading-[0.9] text-brass"
        style={{ fontSize: "clamp(6.5rem, 26vw, 24rem)" }}
      >
        {siteConfig.name}
      </h1>

      <div className="pointer-events-none absolute inset-0 z-10" aria-hidden>
        <TreeCanvasLazy
          placements={placements}
          autoRotate
          controls={false}
          transparent
          cameraPosition={[0, 2.2, 14.5]}
        />
      </div>

      {/* snow drifting in front of the scene */}
      <Particles
        className="pointer-events-none absolute inset-0 z-20"
        quantity={90}
        staticity={60}
        ease={80}
        size={0.9}
        color="#ffffff"
        refresh={false}
      />

      <p className="absolute bottom-5 left-5 z-30 max-w-[15rem] text-sm text-paper/80 md:bottom-8 md:left-10 md:max-w-xs">
        {siteConfig.tagline}
      </p>
      <Link
        href="/playground"
        className="absolute bottom-5 right-5 z-30 text-sm font-semibold text-paper underline underline-offset-4 hover:text-brass md:bottom-8 md:right-10"
      >
        Skip to the playground
      </Link>
    </section>
  );
}
