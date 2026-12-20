"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { awsMode } from "@/lib/aws-config";
import { repo } from "@/lib/repo";
import type { CustomerContact, User } from "@/lib/types";

const input = "sticker-flat mt-1 block w-full px-3 py-2 font-normal outline-offset-2 focus-visible:outline-berry";

export function ContactForm({ user }: { user: User }) {
  const [details, setDetails] = useState<CustomerContact | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;
    repo.getContact(user.id).then(contact => {
      if (!active) return;
      const email = !awsMode && user.email.startsWith("demo-") ? "" : user.email;
      setDetails(contact ?? { email, phone: "", address: "" });
    }).catch(() => {
      if (active) setError("Could not load your contact details.");
    });
    return () => { active = false; };
  }, [user.id, user.email, attempt]);

  function change(field: keyof CustomerContact, value: string) {
    setDetails(current => current && { ...current, [field]: value });
    setError("");
    setSaved(false);
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!details || saving) return;
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      setDetails(await repo.saveContact(user.id, details));
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your details.");
    } finally {
      setSaving(false);
    }
  }

  if (!details) return error ? (
    <div role="alert">{error} <button className="underline" onClick={() => {
      setError("");
      setAttempt(n => n + 1);
    }}>Retry</button></div>
  ) : <p role="status">Loading contact details…</p>;

  return (
    <form className="sticker p-5" onSubmit={save} aria-labelledby="contact-title" autoComplete={awsMode ? "on" : "off"}>
      <h2 id="contact-title" className="text-2xl">Contact details</h2>
      <p className="mt-1 text-sm text-ink-soft">
        {awsMode ? "Your contact email can differ from your sign-in email." :
          "Use sample details. Anyone using this browser can open this demo profile."}
      </p>
      <fieldset disabled={saving} className="mt-4 grid min-w-0 gap-4 text-sm font-semibold sm:grid-cols-2">
        <label>Email address (required)
          <input required type="email" value={details.email} maxLength={254} className={input}
            placeholder="name@example.com" onChange={e => change("email", e.target.value)} />
        </label>
        <label>Contact number (required)
          <input required type="tel" value={details.phone} maxLength={32} className={input}
            placeholder="10 digits or +country code and number" onChange={e => change("phone", e.target.value)} />
        </label>
        <label className="sm:col-span-2">Saved address (optional)
          <textarea rows={2} maxLength={1000} value={details.address ?? ""} className={input}
            placeholder="Building, street, area and city" onChange={e => change("address", e.target.value)} />
        </label>
      </fieldset>
      <p className="mt-1 text-sm text-ink-soft">You’ll choose a delivery address for each order.</p>
      <div className="mt-4 flex flex-wrap items-center gap-3 text-sm font-semibold">
        <Button type="submit" variant="primary" disabled={saving}>{saving ? "Saving…" : "Save details"}</Button>
        {error && <p role="alert" className="text-berry">{error}</p>}
        {saved && <p role="status" className="text-fir">Contact details saved.</p>}
      </div>
    </form>
  );
}
