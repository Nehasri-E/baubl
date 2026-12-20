import type { Order, OrderStatus, Role } from "./types";
import { inr } from "./catalog";

export type OrderSummary = Pick<Order, "id" | "designName" | "vendorName" | "customerName" | "status" | "quote" | "updatedAt" | "history">;
export type OrderNotice = { id: string; orderId: string; title: string; detail: string; at: string };
export const orderChanged = "baubl:order-changed";

const titles: Record<OrderStatus, [string, string]> = {
  REQUESTED: ["Request sent", "New order request"],
  QUOTED: ["Quote received", "Quote sent"],
  ACCEPTED: ["You accepted the quote", "Customer accepted your quote"],
  PAID: ["Demo payment recorded", "Demo payment recorded"],
  IN_PROGRESS: ["Your tree is being made", "You started making the tree"],
  DELIVERED: ["Tree delivered", "You marked the tree delivered"],
  DECLINED: ["Vendor declined the request", "You declined the request"],
  REJECTED: ["You declined the quote", "Customer declined your quote"],
  CANCELLED: ["You cancelled the order", "Customer cancelled the order"],
};

export type OrderEvent = { at: string; status: OrderStatus; quote?: number };
export function eventsFor(order: OrderSummary): OrderEvent[] {
  const events = order.history ?? [];
  if (events.length) return events;
  // Orders saved before event tracking still have their latest known status.
  return [{ at: order.updatedAt, status: order.status, quote: order.quote }];
}

export function parseEvents(values?: (string | null)[] | null) {
  const events: OrderEvent[] = [];
  for (const value of values ?? []) {
    if (!value) continue;
    try {
      const event = JSON.parse(value);
      if (typeof event?.at === "string" && Number.isFinite(Date.parse(event.at)) &&
          typeof event.status === "string" && Object.hasOwn(titles, event.status)) events.push(event);
    } catch { /* Keep the other entries if one record is malformed. */ }
  }
  return events;
}

export function orderNotices(orders: OrderSummary[], role: Role): OrderNotice[] {
  const customer = role === "CUSTOMER";
  return orders.flatMap(order => {
    let quoted = false;
    return eventsFor(order).map(({ at, status, quote }, index) => {
      let title = titles[status][customer ? 0 : 1];
      if (status === "QUOTED") {
        if (quoted) title = customer ? "Quote revised" : "You revised the quote";
        if (quote) title += " · " + inr(quote);
        quoted = true;
      }
      return {
        id: [order.id, at, status, index].join("/"), orderId: order.id, at, title,
        detail: order.designName + " · " + (customer ? order.vendorName : order.customerName),
      };
    }).reverse();
  }).sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}
