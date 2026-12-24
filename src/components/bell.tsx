"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { decideRequest, markSeen } from "@/app/actions/requests";
import type { Notice } from "@/lib/notifications";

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
        <div className="absolute right-0 z-20 mt-2 max-h-96 w-80 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg">
          <p className="border-b border-slate-100 px-4 py-3 text-sm font-bold">Notifications</p>
          {!items.length && <p className="px-4 py-4 text-sm text-slate-500">Nothing new.</p>}
          <ul>
            {items.map((n) => (
              <li key={n.id} className={`space-y-2 border-b border-slate-100 px-4 py-3 text-sm last:border-b-0 ${n.isNew ? "bg-blue-50" : ""}`}>
                <p>{n.text}</p>
                {n.join && <Link href={n.join} onClick={toggle} className="btn inline-block">Join</Link>}
                {n.decide && (
                  <form action={decideRequest} className="flex gap-2">
                    <input type="hidden" name="id" value={n.decide} />
                    <button name="answer" value="accept" className="btn">Accept</button>
                    <button name="answer" value="reject" className="btn-light">Reject</button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
