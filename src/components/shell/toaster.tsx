"use client";

import { useToasts } from "@/lib/store/toast";

export function Toaster() {
  const toasts = useToasts((s) => s.toasts);
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-5 z-[60] flex flex-col items-center gap-2 px-4"
    >
      {toasts.map((t) => (
        <div key={t.id} className="sticker pointer-events-auto px-4 py-2 text-sm font-semibold">
          {t.message}
        </div>
      ))}
    </div>
  );
}
