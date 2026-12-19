"use client";

import { Check, Pencil } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** Click the name or the pencil to rename; Enter or blur to commit, Esc to cancel. */
export function EditableName({
  value,
  onCommit,
  readOnly,
  className,
}: {
  value: string;
  onCommit: (next: string) => void;
  readOnly?: boolean;
  className?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => setDraft(value), [value]);
  useEffect(() => {
    if (editing) input.current?.select();
  }, [editing]);

  function commit() {
    const next = draft.trim();
    setEditing(false);
    if (next && next !== value) onCommit(next);
    else setDraft(value);
  }

  if (readOnly) return <span className={className}>{value}</span>;

  if (editing) {
    return (
      <span className="flex items-center gap-1">
        <input
          ref={input}
          value={draft}
          maxLength={40}
          aria-label="Tree name"
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit();
            if (e.key === "Escape") {
              setDraft(value);
              setEditing(false);
            }
          }}
          className={cn(
            "min-w-0 flex-1 rounded-md border-2 border-ink bg-paper px-2 outline-offset-2 focus-visible:outline-2 focus-visible:outline-berry",
            className,
          )}
        />
        <Check className="size-4 shrink-0" aria-hidden />
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setEditing(true)}
      className="group flex max-w-full items-center gap-2 text-left"
      aria-label={`Rename ${value}`}
    >
      <span className={cn("truncate", className)}>{value}</span>
      <Pencil className="size-4 shrink-0 text-ink-soft group-hover:text-ink" aria-hidden />
    </button>
  );
}
