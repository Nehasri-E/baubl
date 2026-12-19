"use client";

import { Button } from "@/components/ui/button";
import { CustomerProfile } from "@/components/profile/customer-profile";
import { VendorProfile } from "@/components/profile/vendor-profile";
import { useAuth } from "@/lib/auth";

export function ProfileClient() {
  const { user, ready, openAuth } = useAuth();

  if (!ready) return <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-ink-soft">Loading…</div>;

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-6 py-20 text-center">
        <h1 className="text-4xl">Your profile</h1>
        <p className="mt-3 text-ink-soft">Sign in to see your designs, drafts and orders.</p>
        <Button variant="primary" className="mt-6" onClick={() => openAuth()}>
          Sign in
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="text-4xl md:text-5xl">{user.name}</h1>
      <p className="mb-10 mt-1 text-sm text-ink-soft">{user.role === "VENDOR" ? "Vendor account" : "Customer account"}</p>
      {user.role === "VENDOR" ? <VendorProfile user={user} /> : <CustomerProfile user={user} />}
    </div>
  );
}
