"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { decideRequest, markSeen } from "@/app/actions/requests";
import { Avatar } from "@/components/avatar";
import type { Notice } from "@/lib/notifications";

// a small mark on the picture says what kind of news it is
const TONES: Record<Notice["tone"], [string, string]> = {
  new: ["bg-blue-600", "M12 5v14M5 12h14"],
  join: ["bg-emerald-600", "M5 13l4 4L19 7"],
  yes: ["bg-emerald-600", "M5 13l4 4L19 7"],
  ask: ["bg-amber-500", "M12 6v7M12 17.5v.5"],
  no: ["bg-rose-600", "M7 7l10 10M17 7L7 17"],
};

/** "5 min ago", "Yesterday", "12 Dec" */
function ago(iso: string) {
  const minutes = Math.floor((Date.now() - Date.parse(iso)) / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Dhaka" }).format(new Date(iso));
}

/** The rows of the list, in the bell and on the "all notifications" page. */
export function NoticeItems({ items, onPick }: { items: Notice[]; onPick?: () => void }) {
  return items.map((n) => (
    <li key={n.id} className={`flex gap-3 px-4 py-3 ${n.isNew ? "bg-blue-50/60" : "hover:bg-slate-50"}`}>
      <span className="relative h-9 w-9 shrink-0">
        {n.userId && <Avatar userId={n.userId} />}
        <span aria-hidden className={`absolute -right-1 -bottom-1 flex h-4 w-4 items-center justify-center rounded-full text-white ring-2 ring-white ${TONES[n.tone][0]}`}>
          <svg viewBox="0 0 24 24" className="h-2.5 w-2.5 fill-none stroke-current" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d={TONES[n.tone][1]} /></svg>
        </span>
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] leading-snug break-words text-slate-600">
          <span className="font-semibold text-slate-900">{n.who}</span> {n.action} <span className="font-semibold text-slate-900">{n.project}</span>
        </p>
        {n.at && <p className="mt-0.5 text-xs text-slate-400">{ago(n.at)}</p>}
        {n.join && <Link href={n.join} onClick={onPick} className="btn mt-2 rounded-lg px-3 py-1.5 text-xs">Join</Link>}
        {n.decide && (
          <form action={decideRequest} className="mt-2 flex gap-2">
            <input type="hidden" name="id" value={n.decide} />
            <button name="answer" value="accept" className="btn rounded-lg px-3 py-1.5 text-xs">Accept</button>
            <button name="answer" value="reject" className="btn-light rounded-lg px-3 py-1.5 text-xs">Reject</button>
          </form>
        )}
      </div>
      {n.isNew && <span aria-label="New" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-blue-600" />}
    </li>
  ));
}

export function Bell({ items }: { items: Notice[] }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const count = items.filter((n) => n.isNew).length;

  // new requests and invites show up without reloading the page
  useEffect(() => {
    const timer = setInterval(() => document.visibilityState === "visible" && router.refresh(), 30_000);
    return () => clearInterval(timer);
  }, [router]);

  const close = () => {
    // what was new stays highlighted until the list is closed
    if (count) void markSeen();
    setOpen(false);
  };
  const toggle = () => (open ? close() : setOpen(true));

  // closes itself on a click elsewhere, on Escape, or on going to another page
  const box = useRef<HTMLDivElement>(null);
  const path = usePathname();
  const latestClose = useRef(close);
  useEffect(() => {
    latestClose.current = close;
  });
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => !box.current?.contains(e.target as Node) && latestClose.current();
    const escape = (e: KeyboardEvent) => e.key === "Escape" && latestClose.current();
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  const [openedOn, setOpenedOn] = useState(path);
  if (openedOn !== path) {
    setOpenedOn(path);
    setOpen(false);
  }

  return (
    <div ref={box} className="relative">
      <button type="button" onClick={toggle} aria-expanded={open} aria-label={`Notifications (${count} new)`} className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-amber-200 bg-amber-50 text-amber-700 shadow-xs transition hover:bg-amber-100">
        <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5 fill-amber-200 stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 9a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 21h4" />
        </svg>
        {count > 0 && <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white">{count}</span>}
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-2 w-96 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10">
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
            <p className="text-sm font-bold text-slate-900">Notifications</p>
            {count > 0 && <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-800">{count} new</span>}
          </div>
          {!items.length && <p className="px-4 py-8 text-center text-sm text-slate-500">No notifications yet.</p>}
          <ul className="max-h-[26rem] divide-y divide-slate-100 overflow-y-auto">
            <NoticeItems items={items} onPick={close} />
          </ul>
          {items.length > 0 && (
            <Link href="/notifications" onClick={close} className="block border-t border-slate-200 px-4 py-3 text-center text-sm font-semibold text-blue-700 hover:bg-slate-50">
              Show all
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
