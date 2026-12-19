"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/** Thin wrapper over the native <dialog> (focus trap, Esc to close, backdrop for free). */
export function Modal({
  open,
  onClose,
  title,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-label={title}
      className={cn(
        "sticker m-auto w-[min(92vw,28rem)] p-0 backdrop:bg-dusk/60 backdrop:backdrop-blur-[2px]",
        className,
      )}
    >
      <div className="p-6">
        <h2 className="text-2xl">{title}</h2>
        {children}
      </div>
    </dialog>
  );
}
