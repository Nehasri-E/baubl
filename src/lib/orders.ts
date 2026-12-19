import type { Order, OrderStatus } from "./types";

/**
 * Order lifecycle
 *
 *  REQUESTED ──vendor──▶ QUOTED ──customer──▶ ACCEPTED ──customer pays──▶ PAID
 *      │                   │  ▲                                            │
 *      │                   │  └─ vendor can re-quote                      vendor
 *      ├─vendor─▶ DECLINED └─customer─▶ REJECTED                           ▼
 *      └─customer─▶ CANCELLED (until PAID)                         IN_PROGRESS ──▶ DELIVERED
 */

export const TERMINAL: OrderStatus[] = ["DELIVERED", "DECLINED", "REJECTED", "CANCELLED"];

export const isActive = (o: Order) => !TERMINAL.includes(o.status);

export const STATUS_LABEL: Record<OrderStatus, string> = {
  REQUESTED: "Waiting for a quote",
  QUOTED: "Quote ready",
  ACCEPTED: "Awaiting payment",
  PAID: "Paid",
  IN_PROGRESS: "Being made",
  DELIVERED: "Delivered",
  DECLINED: "Declined by vendor",
  REJECTED: "Quote turned down",
  CANCELLED: "Cancelled",
};

/** Colour token for status pills (matches theme tokens). */
export const STATUS_TONE: Record<OrderStatus, "wait" | "action" | "good" | "bad"> = {
  REQUESTED: "wait",
  QUOTED: "action",
  ACCEPTED: "action",
  PAID: "wait",
  IN_PROGRESS: "wait",
  DELIVERED: "good",
  DECLINED: "bad",
  REJECTED: "bad",
  CANCELLED: "bad",
};

export const suggestedQuote = (o: Pick<Order, "decorTotal" | "makingCharge">) =>
  o.decorTotal + o.makingCharge;

/** What does this order need from the viewer right now? Drives the badge on cards. */
export function nextAction(o: Order, viewer: "CUSTOMER" | "VENDOR"): string | null {
  if (viewer === "VENDOR") {
    if (o.status === "REQUESTED") return "Review and send a quote";
    if (o.status === "PAID") return "Start making it";
    if (o.status === "IN_PROGRESS") return "Mark as delivered";
    return null;
  }
  if (o.status === "QUOTED") return "Review the quote";
  if (o.status === "ACCEPTED") return "Complete payment";
  return null;
}

export const canCancel = (o: Order) => ["REQUESTED", "QUOTED", "ACCEPTED"].includes(o.status);
