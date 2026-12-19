"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { siteConfig } from "@/lib/config";

export function SiteFooter() {
  const pathname = usePathname();
  // The 3D pages fill the viewport; no footer there.
  if (pathname.startsWith("/playground") || pathname.startsWith("/view")) return null;
  return (
    <footer className="mt-24 border-t-2 border-ink bg-ink text-paper">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-10 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-display text-3xl">{siteConfig.name}</p>
          <p className="mt-2 max-w-sm text-sm text-paper/70">{siteConfig.tagline}</p>
        </div>
        <ul className="flex gap-6 text-sm font-semibold">
          <li>
            <Link href="/playground" className="underline-offset-4 hover:underline">
              Playground
            </Link>
          </li>
          <li>
            <Link href="/vendors" className="underline-offset-4 hover:underline">
              Vendors
            </Link>
          </li>
          <li>
            <Link href="/profile" className="underline-offset-4 hover:underline">
              Profile
            </Link>
          </li>
        </ul>
        <p className="text-xs text-paper/60">Built for Winter Hacks 2026</p>
      </div>
    </footer>
  );
}
