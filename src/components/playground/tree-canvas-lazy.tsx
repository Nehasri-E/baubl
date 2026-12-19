"use client";

import dynamic from "next/dynamic";

/** WebGL can't render on the server, so the canvas is always loaded client-side. */
export const TreeCanvasLazy = dynamic(
  () => import("./tree-canvas").then((m) => m.TreeCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="grid h-full w-full place-items-center bg-dusk text-paper/70">
        <p className="text-sm">Setting up the tree…</p>
      </div>
    ),
  },
);
