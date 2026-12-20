"use client";

import { Mail, MapPin, Phone, Timer } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { PortfolioImage } from "@/components/vendors/portfolio-image";
import { TreeThumb } from "@/components/playground/tree-thumb";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { decorTotal, inr } from "@/lib/catalog";
import { dotsFromPlacements } from "@/lib/generate";
import { addressError } from "@/lib/validation";
import { repo } from "@/lib/repo";
import { toast } from "@/lib/store/toast";
import type { Design, Vendor } from "@/lib/types";

export function VendorDetailClient({ id }: { id: string }) {
  const router = useRouter();
  const preselected = useSearchParams().get("design");
  const { user, ready, openAuth } = useAuth();

  const [vendor, setVendor] = useState<Vendor | null | undefined>(undefined);
  const [designs, setDesigns] = useState<Design[]>([]);
  const [designId, setDesignId] = useState<string>(preselected ?? "");
  const [address, setAddress] = useState("");
  const [savedAddress, setSavedAddress] = useState("");
  const [addressTouched, setAddressTouched] = useState(false);
  const problem = addressError(address);
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    void repo.getVendor(id).then(setVendor).catch(error => { setVendor(null); toast(error instanceof Error ? error.message : "Could not load vendor."); });
  }, [id]);

  useEffect(() => {
    let active = true;
    setAddress("");
    setAddressTouched(false);
    setNote("");
    setSavedAddress("");
    setDesigns([]);
    if (!user || user.role !== "CUSTOMER") return;
    void repo.getContact(user.id).then(details => {
      if (active) setSavedAddress(details?.address ?? "");
    }).catch(() => { if (active) toast("Could not load your saved address. Enter it below."); });
    void repo.listDesigns(user.id).then((all) => {
      if (!active) return;
      const finalised = all.filter((d) => d.status === "FINALISED");
      setDesigns(finalised);
      setDesignId((cur) => (finalised.some((d) => d.id === cur) ? cur : (finalised[0]?.id ?? "")));
    }).catch(error => { if (active) toast(error instanceof Error ? error.message : "Could not load designs."); });
    return () => { active = false; };
  }, [user]);

  if (vendor === undefined) {
    return <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-ink-soft">Loading…</div>;
  }
  if (vendor === null) {
    return (
      <div className="mx-auto max-w-6xl px-6 py-16">
        <h1 className="text-4xl">Vendor not found</h1>
        <Link href="/vendors" className="mt-4 inline-block font-semibold underline underline-offset-4">
          Back to vendors
        </Link>
      </div>
    );
  }

  const design = designs.find((d) => d.id === designId);
  const decor = design ? decorTotal(design.placements) : 0;
  const suggested = decor + vendor.makingCharge;
  const isOwner = user?.id === vendor.ownerId;

  async function sendRequest(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !design || !vendor || sending) return;
    setAddressTouched(true);
    if (problem) return;
    setSending(true);
    try {
      const order = await repo.createOrder({
        designId: design.id,
        designName: design.name,
        customerId: user.id,
        customerName: user.name,
        vendorId: vendor.id,
        vendorName: vendor.name,
        decorTotal: decor,
        makingCharge: vendor.makingCharge,
        customerNote: note.trim() || undefined,
        deliveryAddress: address.trim(),
      });
      toast(`Request sent to ${vendor.name}`);
      router.push(`/orders/${order.id}`);
    } catch (error) {
      toast(error instanceof Error ? error.message : "Couldn't send the request. Try again.");
      setSending(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <Link href="/vendors" className="text-sm font-semibold underline underline-offset-4 hover:text-berry">
        All vendors
      </Link>
      <div className="mt-4 grid gap-10 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <h1 className="text-4xl md:text-5xl">{vendor.name}</h1>
          <p className="mt-2 max-w-prose text-lg text-ink-soft">{vendor.tagline}</p>
          <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <li className="flex items-center gap-1.5"><MapPin className="size-4" aria-hidden />{vendor.city}</li>
            <li className="flex items-center gap-1.5"><Timer className="size-4" aria-hidden />{vendor.turnaroundDays} day turnaround</li>
            <li className="flex items-center gap-1.5"><Mail className="size-4" aria-hidden />{vendor.email}</li>
            <li className="flex items-center gap-1.5"><Phone className="size-4" aria-hidden />{vendor.phone}</li>
          </ul>

          <h2 className="mt-10 text-2xl">Previous work</h2>
          {vendor.portfolio.length === 0 ? (
            <p className="mt-3 text-sm text-ink-soft">This vendor hasn&apos;t added photos yet.</p>
          ) : (
            <ul className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3">
              {vendor.portfolio.map((p) => (
                <li key={p.id} className="sticker overflow-hidden">
                  <div className="aspect-[4/3] border-b-2 border-ink">
                    <PortfolioImage item={p} />
                  </div>
                  <p className="px-3 py-2 text-sm">{p.caption}</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="sticker p-5">
            <h2 className="text-2xl">Get a quote</h2>

            {!ready ? null : isOwner ? (
              <p className="mt-3 text-sm text-ink-soft">
                This is your public page.{" "}
                <Link href="/profile" className="font-semibold underline underline-offset-4">
                  Edit it from your profile
                </Link>
                .
              </p>
            ) : !user ? (
              <>
                <p className="mt-3 text-sm text-ink-soft">
                  Sign in to send a finalised tree to {vendor.name}.
                </p>
                <Button variant="primary" className="mt-4" onClick={() => openAuth("Sign in to request a quote.")}>
                  Sign in
                </Button>
              </>
            ) : user.role === "VENDOR" ? (
              <p className="mt-3 text-sm text-ink-soft">Vendor accounts can&apos;t place orders. Switch to a customer account.</p>
            ) : designs.length === 0 ? (
              <>
                <p className="mt-3 text-sm text-ink-soft">You need a finalised tree to send. Design one first.</p>
                <Link href="/playground" className="mt-4 inline-block">
                  <Button variant="primary">Open the playground</Button>
                </Link>
              </>
            ) : (
              <form onSubmit={sendRequest} className="mt-3 space-y-4">
                <label className="block text-sm font-semibold">
                  Tree to build
                  <select
                    value={designId}
                    onChange={(e) => setDesignId(e.target.value)}
                    className="sticker-flat mt-1 h-10 w-full px-2 text-sm font-normal"
                  >
                    {designs.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </label>

                {design && (
                  <div className="flex gap-3">
                    <div className="sticker-flat size-20 shrink-0 overflow-hidden">
                      <TreeThumb dots={dotsFromPlacements(design.placements)} />
                    </div>
                    <dl className="flex-1 text-sm">
                      <div className="flex justify-between"><dt>Decor</dt><dd>{inr(decor)}</dd></div>
                      <div className="flex justify-between"><dt>Making charge</dt><dd>{inr(vendor.makingCharge)}</dd></div>
                      <div className="mt-1 flex justify-between border-t-2 border-ink/15 pt-1 font-semibold">
                        <dt>Starting estimate</dt><dd>{inr(suggested)}</dd>
                      </div>
                    </dl>
                  </div>
                )}

                <label className="block text-sm font-semibold">
                  Delivery address (required)
                  <textarea
                    required
                    maxLength={1000}
                    onBlur={() => setAddressTouched(true)}
                    onInvalid={() => setAddressTouched(true)}
                    aria-invalid={addressTouched && !!problem}
                    aria-describedby="address-help"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    rows={2}
                    className="sticker-flat mt-1 w-full p-2 text-sm font-normal"
                  />
                </label>
                {savedAddress && (
                  <button type="button" className="text-sm font-semibold underline underline-offset-4 hover:text-berry"
                    onClick={() => { setAddress(savedAddress); setAddressTouched(true); }}>
                    Use saved address
                  </button>
                )}
                <p id="address-help" role="status" className={addressTouched && problem ? "text-sm font-semibold text-berry" : "text-xs text-ink-soft"}>
                  {addressTouched && problem ? problem : "Include your building, street and city. Use a fictional address for testing."}
                </p>
                <label className="block text-sm font-semibold">
                  Note to the vendor <span className="font-normal text-ink-soft">(optional)</span>
                  <textarea
                    maxLength={1000} value={note}
                    onChange={(e) => setNote(e.target.value)}
                    rows={2}
                    placeholder="Tree height, delivery date, anything special"
                    className="sticker-flat mt-1 w-full p-2 text-sm font-normal"
                  />
                </label>

                <p className="text-xs text-ink-soft">
                  {vendor.name} will review your design and reply with a final price. You pay
                  nothing until you accept it.
                </p>
                <Button type="submit" variant="primary" size="lg" className="w-full" disabled={sending || !design}>
                  Send request
                </Button>
              </form>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
