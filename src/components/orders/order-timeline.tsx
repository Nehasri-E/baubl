import { Check } from "lucide-react";
import type { OrderStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const STEPS: { status: OrderStatus; label: string }[] = [
  { status: "REQUESTED", label: "Requested" },
  { status: "QUOTED", label: "Quoted" },
  { status: "ACCEPTED", label: "Accepted" },
  { status: "PAID", label: "Paid" },
  { status: "IN_PROGRESS", label: "Making" },
  { status: "DELIVERED", label: "Delivered" },
];

export function OrderTimeline({ status }: { status: OrderStatus }) {
  const current = STEPS.findIndex((s) => s.status === status);
  return (
    <ol className="flex items-start" aria-label="Order progress">
      {STEPS.map((s, i) => {
        const done = current >= 0 && i < current;
        const here = i === current;
        return (
          <li key={s.status} className="relative flex flex-1 flex-col items-center text-center" aria-current={here ? "step" : undefined}>
            {i > 0 && (
              <span
                aria-hidden
                className={cn("absolute right-1/2 top-3 h-0.5 w-full", i <= current ? "bg-ink" : "bg-ink/20")}
              />
            )}
            <span
              className={cn(
                "relative z-10 grid size-6 place-items-center rounded-full border-2 border-ink text-xs",
                done && "bg-ink text-paper",
                here && "bg-brass",
                !done && !here && "bg-paper",
              )}
            >
              {done ? <Check className="size-3.5" aria-hidden /> : null}
            </span>
            <span className={cn("mt-1.5 text-[11px] leading-tight", here ? "font-semibold" : "text-ink-soft")}>
              {s.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
