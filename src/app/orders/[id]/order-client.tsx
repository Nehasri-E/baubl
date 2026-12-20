"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { OrderTimeline } from "@/components/orders/order-timeline";
import { StatusPill } from "@/components/orders/status-pill";
import { TreeThumb } from "@/components/playground/tree-thumb";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { inr } from "@/lib/catalog";
import { shortDate } from "@/lib/format";
import { dotsFromPlacements } from "@/lib/generate";
import { canCancel, suggestedQuote, TERMINAL } from "@/lib/orders";
import { repo } from "@/lib/repo";
import { toast } from "@/lib/store/toast";
import type { Design, Order, OrderStatus, Vendor } from "@/lib/types";

export function OrderClient({ id }: { id: string }) {
  const router = useRouter();
  const { user, ready, openAuth } = useAuth();
  const [order, setOrder] = useState<Order | null | undefined>(undefined);
  const [design, setDesign] = useState<Design | null>(null);
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [busy, setBusy] = useState(false);

  const [price, setPrice] = useState("");
  const [vendorNote, setVendorNote] = useState("");

  const load = useCallback(async () => {
    if (!ready) return;
    if (!user) { setOrder(null); setVendor(null); setDesign(null); return; }
    const o = await repo.getOrder(id);
    if (o) {
      const [d, v] = await Promise.all([repo.getDesign(o.designId), repo.getVendor(o.vendorId)]);
      setDesign(d); setVendor(v);
      setPrice(String(o.quote ?? suggestedQuote(o)));
      setVendorNote(o.vendorNote ?? "");
    }
    setOrder(o);
  }, [id, ready, user]);

  useEffect(() => {
    void load().catch(error => { setOrder(null); toast(error instanceof Error ? error.message : "Could not load order."); });
  }, [load]);

  if (!ready || order === undefined) {
    return <div className="mx-auto max-w-4xl px-6 py-10 text-sm text-ink-soft">Loading order…</div>;
  }
  if (!user) {
    return (
      <Gate title="Sign in to see this order">
        <Button variant="primary" onClick={() => openAuth("Sign in to see your orders.")}>Sign in</Button>
      </Gate>
    );
  }
  if (order === null) {
    return <Gate title="Order not found"><Link href="/profile" className="font-semibold underline underline-offset-4">Back to your profile</Link></Gate>;
  }

  const isCustomer = user.id === order.customerId;
  const isVendor = !!vendor && vendor.ownerId === user.id;
  if (!isCustomer && !isVendor) {
    return <Gate title="This order isn't yours"><Link href="/profile" className="font-semibold underline underline-offset-4">Back to your profile</Link></Gate>;
  }

  async function move(status: OrderStatus, patch: Partial<Order> = {}, message?: string) {
    setBusy(true);
    try {
      await repo.updateOrder(order!.id, { status, ...patch, updatedAt: order!.updatedAt });
      if (message) toast(message);
      await load();
      return true;
    } catch (error) {
      toast(error instanceof Error ? error.message : "Could not update order.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  const quoteValue = Number(price);
  const validQuote = Number.isSafeInteger(quoteValue) && quoteValue > 0 && quoteValue <= 100000000;
  const finished = TERMINAL.includes(order.status);

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <Link href="/profile" className="text-sm font-semibold underline underline-offset-4 hover:text-berry">
        Back to profile
      </Link>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="text-4xl">{order.designName}</h1>
        <StatusPill status={order.status} />
      </div>
      <p className="mt-1 text-sm text-ink-soft">
        {isCustomer ? `Ordered from ${order.vendorName}` : `Requested by ${order.customerName}`} on {shortDate(order.createdAt)}
      </p>

      {!finished && (
        <div className="sticker mt-6 p-5">
          <OrderTimeline status={order.status} />
        </div>
      )}

      <div className="mt-6 grid gap-6 md:grid-cols-[1fr_1.2fr]">
        <section className="sticker overflow-hidden">
          <div className="aspect-square border-b-2 border-ink">
            {design ? <TreeThumb dots={dotsFromPlacements(design.placements)} /> : <div className="h-full bg-ink/10" />}
          </div>
          <div className="p-3">
            <Link
              href={`/view/${order.designId}`}
              target={isVendor ? "_blank" : undefined}
              className="text-sm font-semibold underline underline-offset-4 hover:text-berry"
            >
              Open in the 3D viewer
            </Link>
          </div>
        </section>

        <div className="space-y-6">
          <section className="sticker p-5">
            <h2 className="text-2xl">Price</h2>
            <dl className="mt-3 space-y-1 text-sm">
              <div className="flex justify-between"><dt>Decor</dt><dd>{inr(order.decorTotal)}</dd></div>
              <div className="flex justify-between"><dt>Making charge</dt><dd>{inr(order.makingCharge)}</dd></div>
              <div className="flex justify-between text-ink-soft"><dt>Starting estimate</dt><dd>{inr(suggestedQuote(order))}</dd></div>
              {order.quote !== undefined && (
                <div className="flex justify-between border-t-2 border-ink/15 pt-2 text-base font-semibold">
                  <dt>Vendor&apos;s quote</dt><dd>{inr(order.quote)}</dd>
                </div>
              )}
            </dl>
            {order.vendorNote && (
              <p className="mt-3 rounded-lg bg-frost p-3 text-sm"><span className="font-semibold">{order.vendorName}:</span> {order.vendorNote}</p>
            )}
          </section>

          {(order.deliveryAddress || order.customerNote) && (
            <section className="sticker p-5 text-sm">
              <h2 className="text-2xl">From the customer</h2>
              {order.deliveryAddress && <p className="mt-2"><span className="font-semibold">Deliver to:</span> {order.deliveryAddress}</p>}
              {order.customerNote && <p className="mt-1"><span className="font-semibold">Note:</span> {order.customerNote}</p>}
            </section>
          )}

          {/* ---------- actions ---------- */}
          {!finished && (
            <section className="sticker p-5">
              <h2 className="text-2xl">What&apos;s next</h2>

              {isCustomer && order.status === "REQUESTED" && (
                <p className="mt-2 text-sm text-ink-soft">{order.vendorName} is reviewing your design. You&apos;ll see their price here.</p>
              )}
              {isCustomer && order.status === "QUOTED" && order.quote !== undefined && (
                <div className="mt-2">
                  <p className="text-sm">{order.vendorName} will build this for <span className="font-semibold">{inr(order.quote)}</span>.</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      variant="primary"
                      disabled={busy}
                      onClick={async () => {
                        if (await move("ACCEPTED")) router.push(`/checkout/${order.id}`);
                      }}
                    >
                      Accept and pay
                    </Button>
                    <Button disabled={busy} onClick={() => move("REJECTED", {}, "Quote turned down")}>Turn it down</Button>
                  </div>
                </div>
              )}
              {isCustomer && order.status === "ACCEPTED" && (
                <div className="mt-2">
                  <p className="text-sm text-ink-soft">You accepted the quote. Pay to start the build.</p>
                  <Link href={`/checkout/${order.id}`} className="mt-3 inline-block"><Button variant="primary">Go to payment</Button></Link>
                </div>
              )}
              {isCustomer && order.status === "PAID" && <p className="mt-2 text-sm text-ink-soft">Demo payment recorded. Waiting for {order.vendorName} to start.</p>}
              {isCustomer && order.status === "IN_PROGRESS" && <p className="mt-2 text-sm text-ink-soft">{order.vendorName} is making your tree.</p>}

              {isVendor && (order.status === "REQUESTED" || order.status === "QUOTED") && (
                <form
                  className="mt-3 space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!validQuote) return;
                    void move("QUOTED", { quote: Math.round(quoteValue), vendorNote: vendorNote.trim() || undefined }, "Quote sent");
                  }}
                >
                  <label className="block text-sm font-semibold">
                    Your price (₹)
                    <input
                      type="number"
                      required min={1} max={100000000} step={1}
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      className="sticker-flat mt-1 h-10 w-full px-3 text-sm font-normal"
                    />
                    <span className="mt-1 block text-xs font-normal text-ink-soft">
                      Starts at decor + your making charge ({inr(suggestedQuote(order))}). Change it if the build is easier or harder.
                    </span>
                  </label>
                  <label className="block text-sm font-semibold">
                    Message <span className="font-normal text-ink-soft">(optional)</span>
                    <textarea value={vendorNote} onChange={(e) => setVendorNote(e.target.value)} rows={2} className="sticker-flat mt-1 w-full p-2 text-sm font-normal" />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <Button type="submit" variant="primary" disabled={busy || !validQuote}>
                      {order.status === "QUOTED" ? "Update quote" : "Send quote"}
                    </Button>
                    {order.status === "REQUESTED" && (
                      <Button type="button" disabled={busy} onClick={() => move("DECLINED", { vendorNote: vendorNote.trim() || undefined }, "Request declined")}>
                        Decline
                      </Button>
                    )}
                  </div>
                </form>
              )}
              {isVendor && order.status === "ACCEPTED" && <p className="mt-2 text-sm text-ink-soft">The customer accepted your quote. Waiting for payment.</p>}
              {isVendor && order.status === "PAID" && (
                <div className="mt-2">
                  <p className="text-sm text-ink-soft">Demo payment recorded. Start making the tree.</p>
                  <Button variant="primary" className="mt-3" disabled={busy} onClick={() => move("IN_PROGRESS", {}, "Marked as in progress")}>Start making it</Button>
                </div>
              )}
              {isVendor && order.status === "IN_PROGRESS" && (
                <Button variant="primary" className="mt-3" disabled={busy} onClick={() => move("DELIVERED", {}, "Marked as delivered")}>Mark as delivered</Button>
              )}

              {isCustomer && canCancel(order) && (
                <Button variant="ghost" size="sm" className="mt-3" disabled={busy} onClick={() => move("CANCELLED", {}, "Order cancelled")}>
                  Cancel this request
                </Button>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

function Gate({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-xl px-6 py-20 text-center">
      <h1 className="text-4xl">{title}</h1>
      <div className="mt-6">{children}</div>
    </div>
  );
}
