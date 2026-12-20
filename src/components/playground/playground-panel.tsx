"use client";

import { Eye, EyeOff, MousePointer2, Redo2, Trash2, Undo2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { EditableName } from "@/components/design/editable-name";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useAuth } from "@/lib/auth";
import { CATALOG } from "@/lib/catalog";
import { saveWorkingDraft } from "@/lib/editor-actions";
import { repo } from "@/lib/repo";
import { useEditor } from "@/lib/store/editor";
import { toast } from "@/lib/store/toast";
import { cn } from "@/lib/utils";
import { DecorIcon } from "./decor-icon";

export function PlaygroundPanel() {
  const router = useRouter();
  const { user, openAuth } = useAuth();
  const [open, setOpen] = useState(true);
  const [confirmFinalise, setConfirmFinalise] = useState(false);
  const [busy, setBusy] = useState(false);

  const name = useEditor((s) => s.name);
  const placements = useEditor((s) => s.placements);
  const armed = useEditor((s) => s.armedDecorId);
  const selectedUid = useEditor((s) => s.selectedUid);
  const canUndo = useEditor((s) => s.past.length > 0);
  const canRedo = useEditor((s) => s.future.length > 0);
  const { arm, undo, redo, restart, removeSelected, setName } = useEditor.getState();

  // Keyboard: Esc, Delete, Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, dialog")) return;
      const s = useEditor.getState();
      if (e.key === "Escape") {
        s.arm(null);
        s.select(null);
      } else if (e.key === "Delete" || e.key === "Backspace") {
        s.removeSelected();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) s.redo();
        else s.undo();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const counts = new Map<string, number>();
  for (const p of placements) counts.set(p.decorId, (counts.get(p.decorId) ?? 0) + 1);

  async function saveDraft() {
    if (!user) return openAuth("Sign in to save your tree as a draft.");
    if (placements.length === 0) return toast("Add a few decorations first.");
    setBusy(true);
    try {
      await saveWorkingDraft(user);
      toast("Draft saved");
    } catch (error) {
      toast(error instanceof Error ? error.message : "Could not save draft.");
    } finally {
      setBusy(false);
    }
  }

  function askFinalise() {
    if (placements.length === 0) return toast("Add a few decorations first.");
    if (!user) return openAuth("Sign in to finalise your tree.");
    setConfirmFinalise(true);
  }

  async function finalise() {
    if (!user) return;
    setBusy(true);
    try {
      const s = useEditor.getState();
      const saved = await repo.saveDesign({
        id: s.designId ?? undefined,
        ownerId: user.id,
        ownerName: user.name,
        name: s.name,
        status: "FINALISED",
        placements: s.placements,
      });
      s.reset();
      sessionStorage.setItem("baubl:celebrate", saved.id);
      router.push(`/design/${saved.id}`);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Couldn't finalise. Try again.");
      setBusy(false);
      setConfirmFinalise(false);
    }
  }

  if (!open) {
    return (
      <Button
        variant="secondary"
        onClick={() => setOpen(true)}
        className="absolute right-3 top-3 z-10 md:right-5 md:top-5"
      >
        <Eye className="size-4" aria-hidden /> Show decor
      </Button>
    );
  }

  return (
    <>
      <aside
        aria-label="Decorations"
        className={cn(
          "sticker absolute inset-x-3 bottom-3 z-10 max-h-[58dvh] overflow-y-auto p-3 text-ink",
          "md:inset-x-auto md:bottom-auto md:right-5 md:top-5 md:max-h-[calc(100dvh-7rem)] md:w-[20.5rem] md:p-4",
        )}
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <EditableName
            value={name}
            onCommit={setName}
            className="font-display text-xl"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="flex shrink-0 items-center gap-1 text-sm underline underline-offset-2 hover:text-berry"
          >
            <EyeOff className="size-4" aria-hidden /> Hide
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {CATALOG.map((d) => {
            const isArmed = armed === d.id;
            const n = counts.get(d.id) ?? 0;
            return (
              <button
                key={d.id}
                type="button"
                aria-pressed={isArmed}
                title={`${d.name}`}
                onClick={() => arm(isArmed ? null : d.id)}
                className={cn(
                  "sticker-flat relative flex aspect-square flex-col items-center justify-center gap-1 p-1.5 text-[11px] font-semibold leading-tight transition-[transform,box-shadow,background-color] duration-100",
                  isArmed
                    ? "-translate-y-0.5 bg-brass shadow-sticker-sm"
                    : "hover:-translate-y-0.5 hover:shadow-sticker-sm",
                )}
              >
                <DecorIcon kind={d.kind} color={d.color} className="size-9" />
                <span className="line-clamp-2 text-center">{d.name}</span>
                {n > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 grid min-w-5 place-items-center rounded-full border-2 border-ink bg-berry px-1 text-[10px] text-paper">
                    {n}
                  </span>
                )}
              </button>
            );
          })}
          {/* Ninth tile: put the decor down and select what's already on the tree */}
          <button
            type="button"
            aria-pressed={armed === null}
            onClick={() => arm(null)}
            className={cn(
              "sticker-flat flex aspect-square flex-col items-center justify-center gap-1 p-1.5 text-[11px] font-semibold leading-tight",
              armed === null ? "bg-ink text-paper" : "hover:-translate-y-0.5 hover:shadow-sticker-sm",
            )}
          >
            <MousePointer2 className="size-7" aria-hidden />
            <span>Select</span>
          </button>
        </div>

        <p className="mt-3 min-h-9 text-xs text-ink-soft" aria-live="polite">
          {selectedUid
            ? "Selected. Press Delete or use Remove."
            : armed
              ? "Click the tree to place it. Esc to stop."
              : placements.length === 0
                ? "Pick a decoration, then click the tree. Drag to look around."
                : "Click a decoration to select it."}
        </p>

        <div className="mt-1 flex items-center justify-center gap-2">
          <Button variant="ghost" size="icon" onClick={undo} disabled={!canUndo} aria-label="Undo">
            <Undo2 className="size-5" />
          </Button>
          <Button variant="ghost" size="icon" onClick={redo} disabled={!canRedo} aria-label="Redo">
            <Redo2 className="size-5" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={removeSelected}
            disabled={!selectedUid}
            aria-label="Remove selected decoration"
          >
            <Trash2 className="size-4" /> Remove
          </Button>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          <Button variant="secondary" onClick={restart} disabled={placements.length === 0}>
            Restart
          </Button>
          <Button variant="secondary" onClick={saveDraft} disabled={busy} className="leading-tight">
            Save draft
          </Button>
          <Button variant="primary" onClick={askFinalise} disabled={busy}>
            Finalise
          </Button>
        </div>
      </aside>

      <Modal
        open={confirmFinalise}
        onClose={() => setConfirmFinalise(false)}
        title={`Finalise “${name}”?`}
      >
        <p className="mt-2 text-sm text-ink-soft">
          A finalised tree can&apos;t be edited. You&apos;ll get a shopping list with links and a
          shareable link, and you can send it to a vendor to build. Want to keep tweaking? Save it
          as a draft instead.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button onClick={() => setConfirmFinalise(false)}>Keep editing</Button>
          <Button variant="primary" onClick={finalise} disabled={busy}>
            Finalise tree
          </Button>
        </div>
      </Modal>
    </>
  );
}
