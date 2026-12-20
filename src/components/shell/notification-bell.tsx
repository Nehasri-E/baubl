"use client";

import { Bell, CheckCheck, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { awsMode } from "@/lib/aws-config";
import { orderChanged, type OrderNotice } from "@/lib/notifications";
import { repo } from "@/lib/repo";
import type { User } from "@/lib/types";

function readIds(key: string): Set<string> {
  try {
    return new Set(JSON.parse(window.localStorage.getItem(key) ?? "[]"));
  } catch { return new Set(); }
}

const date = new Intl.DateTimeFormat("en-IN", {
  month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
});

export function NotificationBell({ user, onNavigate }: {
  user: User;
  onNavigate: (event: React.MouseEvent, href: string) => void;
}) {
  const path = usePathname();
  const key = "baubl:read:" + (awsMode ? "aws:" : "local:") + user.id;
  const [seen, setSeen] = useState(() => readIds(key));
  const [items, setItems] = useState<OrderNotice[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const request = useRef(0);

  const refresh = useCallback(async () => {
    const id = ++request.current;
    try {
      const notices = await repo.listNotifications(user);
      if (id !== request.current) return;
      setItems(notices);
      setFailed(false);
    } catch {
      if (id === request.current) setFailed(true);
    }
  }, [user]);

  useEffect(() => {
    const visible = () => { if (!document.hidden) void refresh(); };
    const storage = (e: StorageEvent) => {
      if (e.key === key || !e.key) setSeen(readIds(key));
      if (!awsMode && e.key === "baubl:db:v1") visible();
    };
    visible();
    const timer = awsMode ? window.setInterval(visible, 30000) : undefined;
    window.addEventListener(orderChanged, refresh);
    window.addEventListener("storage", storage);
    window.addEventListener("focus", visible);
    document.addEventListener("visibilitychange", visible);
    return () => {
      request.current++;
      window.clearInterval(timer);
      window.removeEventListener(orderChanged, refresh);
      window.removeEventListener("storage", storage);
      window.removeEventListener("focus", visible);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [key, refresh]);

  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setOpen(false); button.current?.focus(); }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("focusin", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("focusin", close);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const unread = items?.filter(item => !seen.has(item.id)).length ?? 0;
  function markRead(ids: string[]) {
    const next = new Set([...seen, ...readIds(key), ...ids]);
    setSeen(next);
    try { window.localStorage.setItem(key, JSON.stringify([...next])); }
    catch { /* Keep read state for this session if storage is unavailable. */ }
  }

  return (
    <div ref={root} className="relative">
      <button type="button" ref={button} aria-label={`Notifications, ${unread} unread`}
        aria-expanded={open} aria-controls={open ? "order-notices" : undefined}
        onClick={() => { if (!open) void refresh(); setOpen(!open); }}
        className="relative grid size-9 place-items-center rounded-full hover:bg-brass/20 focus-visible:outline-2">
        <Bell className="size-5" aria-hidden />
        {unread > 0 && <span aria-hidden className="absolute -right-0.5 -top-0.5 min-w-4 rounded-full bg-berry px-1 text-center text-[10px] font-bold leading-4 text-white">
          {unread > 99 ? "99+" : unread}
        </span>}
      </button>
      {open && (
        <section id="order-notices" aria-label="Order notifications"
          className="sticker fixed right-3 top-14 z-50 flex max-h-[calc(100dvh-5rem)] w-[min(23rem,calc(100vw-1.5rem))] flex-col overflow-hidden text-ink md:absolute md:right-0 md:top-11">
          <div className="flex items-center gap-2 border-b border-ink/15 px-4 py-3">
            <h2 className="mr-auto text-xl">Notifications</h2>
            {unread > 0 && <button type="button" className="inline-flex items-center gap-1 text-xs font-semibold text-fir hover:underline"
              onClick={() => markRead((items ?? []).map(item => item.id))}>
              <CheckCheck aria-hidden className="size-4" /> Mark all read
            </button>}
            <button type="button" aria-label="Close notifications" className="p-1"
              onClick={() => { setOpen(false); button.current?.focus(); }}><X className="size-4" aria-hidden /></button>
          </div>
          {failed && <p role="status" className="p-4 text-sm">Couldn’t refresh updates. <button className="underline" onClick={refresh}>Retry</button></p>}
          {!failed && !items?.length && <p className="p-5 text-sm text-ink-soft">
            {items ? "No order updates yet." : "Checking for updates…"}
          </p>}
          <ul className="divide-y divide-ink/10 overflow-y-auto overscroll-contain">
            {items?.map(item => {
              const href = "/orders/" + encodeURIComponent(item.orderId);
              const isNew = !seen.has(item.id);
              return <li key={item.id}>
                <Link href={href} className={"flex items-start gap-3 px-4 py-3 hover:bg-brass/15 " + (isNew ? "bg-frost" : "")}
                  onClick={e => {
                    markRead([item.id]);
                    setOpen(false);
                    if (path === href && !e.metaKey && !e.ctrlKey) {
                      e.preventDefault();
                      window.location.reload();
                    } else onNavigate(e, href);
                  }}>
                  <span className={"mt-1.5 size-2 shrink-0 rounded-full " + (isNew ? "bg-berry" : "bg-ink/15")}>
                    {isNew && <span className="sr-only">Unread</span>}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{item.title}</p>
                    <p className="truncate text-sm text-ink-soft">{item.detail}</p>
                    <time className="text-xs text-ink-soft" dateTime={item.at}>{date.format(new Date(item.at))}</time>
                  </div>
                </Link>
              </li>;
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
