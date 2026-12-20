"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { PlaygroundPanel } from "@/components/playground/playground-panel";
import { TreeCanvasLazy } from "@/components/playground/tree-canvas-lazy";
import { useAuth } from "@/lib/auth";
import { repo } from "@/lib/repo";
import { useEditor } from "@/lib/store/editor";
import { toast } from "@/lib/store/toast";

export function PlaygroundClient() {
  const router = useRouter();
  const params = useSearchParams();
  const draftId = params.get("draft");
  const { user, ready } = useAuth();
  const [loaded, setLoaded] = useState(false);

  const placements = useEditor((s) => s.placements);
  const armedDecorId = useEditor((s) => s.armedDecorId);
  const selectedUid = useEditor((s) => s.selectedUid);
  const { place, select } = useEditor.getState();

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;

    async function init() {
      if (!draftId) {
        // Fresh visit: restore whatever was being worked on (guests included).
        await useEditor.persist.rehydrate();
        if (!cancelled) setLoaded(true);
        return;
      }
      const design = await repo.getDesign(draftId);
      if (cancelled) return;
      if (!design) {
        toast("That draft doesn't exist.");
        router.replace("/playground");
        return;
      }
      if (design.status === "FINALISED") {
        router.replace(`/design/${design.id}`);
        return;
      }
      if (design.ownerId !== user?.id) {
        router.replace(`/view/${design.id}`);
        return;
      }
      useEditor.getState().load({ id: design.id, name: design.name, placements: design.placements });
      setLoaded(true);
    }

    void init().catch(error => { if (!cancelled) { toast(error instanceof Error ? error.message : "Could not load draft."); router.replace("/playground"); setLoaded(true); } });
    return () => {
      cancelled = true;
    };
  }, [ready, draftId, user?.id, router]);

  return (
    <div className="night relative h-[calc(100dvh-4rem)] overflow-hidden">
      {loaded ? (
        <>
          <TreeCanvasLazy
            placements={placements}
            edit={{ armedDecorId, selectedUid, onPlace: place, onSelect: select }}
          />
          <PlaygroundPanel />
        </>
      ) : (
        <div className="grid h-full place-items-center text-paper/70">
          <p className="text-sm">Opening your tree…</p>
        </div>
      )}
    </div>
  );
}
