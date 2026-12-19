import { STATUS_LABEL, STATUS_TONE } from "@/lib/orders";
import type { OrderStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const TONE = {
  wait: "bg-paper text-ink",
  action: "bg-brass text-ink",
  good: "bg-fir text-paper",
  bad: "bg-berry/15 text-berry-deep",
} as const;

export function StatusPill({ status, className }: { status: OrderStatus; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border-2 border-ink px-2.5 py-0.5 text-xs font-semibold",
        TONE[STATUS_TONE[status]],
        className,
      )}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}
