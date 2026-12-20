"use client";

import { useCallback, useEffect, useState } from "react";
import { OrderCard } from "@/components/orders/order-card";
import { repo } from "@/lib/repo";
import { isActive } from "@/lib/orders";
import { toast } from "@/lib/store/toast";
import type { Design, Order, User } from "@/lib/types";
import { ContactForm } from "./contact-form";
import { DesignCard } from "./design-card";
import { Section } from "./section";

export function CustomerProfile({ user }: { user: User }) {
  const [designs, setDesigns] = useState<Design[] | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);

  const load = useCallback(async () => {
    const [d, o] = await Promise.all([repo.listDesigns(user.id), repo.listOrdersForCustomer(user.id)]);
    setDesigns(d);
    setOrders(o);
  }, [user.id]);

  useEffect(() => {
    void load().catch(error => { setDesigns([]); toast(error instanceof Error ? error.message : "Could not load profile."); });
  }, [load]);

  if (designs === null) return <p className="text-sm text-ink-soft">Loading…</p>;

  const saved = designs.filter((d) => d.status === "FINALISED");
  const drafts = designs.filter((d) => d.status === "DRAFT");
  const current = orders.filter(isActive);
  const history = orders.filter((o) => !isActive(o));

  async function remove(d: Design) {
    try {
      await repo.deleteDesign(d.id);
      toast(`Deleted “${d.name}”`);
      await load();
    } catch { toast("Could not delete the draft. Refresh and try again."); }
  }

  return (
    <>
      <ContactForm key={user.id} user={user} />
      <Section title="My designs" count={saved.length} empty="Finalised trees show up here. Open the playground to make one.">
        {saved.map((d) => <DesignCard key={d.id} design={d} />)}
      </Section>
      <Section title="My drafts" count={drafts.length} empty="No drafts. Anything you leave unfinished in the playground is saved here.">
        {drafts.map((d) => <DesignCard key={d.id} design={d} onDelete={remove} />)}
      </Section>
      <Section title="Current orders" count={current.length} empty="No orders in progress. Send a finalised tree to a vendor to get started.">
        {current.map((o) => <li key={o.id}><OrderCard order={o} viewer="CUSTOMER" /></li>)}
      </Section>
      <Section title="Order history" count={history.length} empty="Delivered and closed orders land here.">
        {history.map((o) => <li key={o.id}><OrderCard order={o} viewer="CUSTOMER" /></li>)}
      </Section>
    </>
  );
}
