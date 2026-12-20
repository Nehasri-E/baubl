"use client";

import { CheckCircle2, Lock } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { inr } from "@/lib/catalog";
import { toast } from "@/lib/store/toast";
import { nowIso } from "@/lib/ids";
import { repo } from "@/lib/repo";
import type { Order } from "@/lib/types";

/** Mock checkout. No network, no card processing. It just flips the order to PAID. */
export function CheckoutClient({ id }: { id: string }) {
  const { user, ready, openAuth } = useAuth();
  const [order, setOrder] = useState<Order | null | undefined>(undefined);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    if (!ready) return;
    if (!user) { setOrder(null); return; }
    void repo.getOrder(id).then(setOrder).catch(error => { setOrder(null); toast(error instanceof Error ? error.message : "Could not load order."); });
  }, [id, ready, user]);

  if (!ready || order === undefined) {
    return <div className="mx-auto max-w-xl px-6 py-10 text-sm text-ink-soft">Loading…</div>;
  }
  if (!user) {
    return (
      <Shell title="Sign in to pay">
        <Button variant="primary" onClick={() => openAuth("Sign in to complete your payment.")}>Sign in</Button>
      </Shell>
    );
  }
  if (!order || order.customerId !== user.id) {
    return <Shell title="We can't find that order"><Link href="/profile" className="font-semibold underline underline-offset-4">Back to your profile</Link></Shell>;
  }

  if (order.status === "PAID" || order.status === "IN_PROGRESS" || order.status === "DELIVERED") {
    return (
      <Shell title="Demo payment recorded">
        <CheckCircle2 className="mx-auto size-12 text-fir" aria-hidden />
        <p className="mt-3 text-ink-soft">
          {order.vendorName} has been told to start on “{order.designName}”.
        </p>
        <Link href={`/orders/${order.id}`} className="mt-5 inline-block"><Button variant="primary">Track your order</Button></Link>
      </Shell>
    );
  }
  if (order.status !== "ACCEPTED" || order.quote === undefined) {
    return (
      <Shell title="Nothing to pay yet">
        <p className="text-ink-soft">You can pay once you&apos;ve accepted the vendor&apos;s quote.</p>
        <Link href={`/orders/${order.id}`} className="mt-5 inline-block"><Button>Back to the order</Button></Link>
      </Shell>
    );
  }

  const quote = order.quote;

  async function pay(e: React.FormEvent) {
    e.preventDefault();
    setPaying(true);
    try {
      const updated = await repo.updateOrder(order!.id, { status: "PAID", paidAt: nowIso(), updatedAt: order!.updatedAt });
      setOrder(updated);
    } catch (error) {
      toast(error instanceof Error ? error.message : "Could not record demo payment.");
    } finally { setPaying(false); }
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <h1 className="text-4xl">Pay {order.vendorName}</h1>
      <p className="mt-2 text-sm text-ink-soft">For “{order.designName}”</p>

      <div className="mt-6 grid gap-6 md:grid-cols-[1.2fr_1fr]">
        <form onSubmit={pay} className="sticker space-y-4 p-5">
          <p className="rounded-lg bg-brass/30 p-3 text-xs font-semibold">
            Demo checkout only. No payment is processed. Do not enter real card details.
          </p>
          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={paying}>
            <Lock className="size-4" aria-hidden />
            {paying ? "Processing…" : `Simulate payment of ${inr(quote)}`}
          </Button>
        </form>

        <section className="sticker h-fit p-5">
          <h2 className="text-2xl">Summary</h2>
          <dl className="mt-3 space-y-1 text-sm">
            <div className="flex justify-between"><dt>Decor</dt><dd>{inr(order.decorTotal)}</dd></div>
            <div className="flex justify-between"><dt>Making charge</dt><dd>{inr(order.makingCharge)}</dd></div>
            <div className="flex justify-between border-t-2 border-ink/15 pt-2 text-lg font-semibold">
              <dt>Agreed price</dt><dd>{inr(quote)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-ink-soft">This simulation does not trigger a vendor payout.</p>
        </section>
      </div>
    </div>
  );
}

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-xl px-6 py-20 text-center">
      <h1 className="text-4xl">{title}</h1>
      <div className="mt-6">{children}</div>
    </div>
  );
}
