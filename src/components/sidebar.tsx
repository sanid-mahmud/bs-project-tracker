"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/actions/account";
import { Avatar } from "./avatar";

// 24×24 line icons
const ICONS = {
  home: "M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z",
  table: "M4 5h16v14H4zM4 10h16M10 10v9",
  people: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7M18 14.5a7 7 0 0 1 4 6.5",
  folder: "M3 6h6l2 2h10v11H3z",
  history: "M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2",
  archive: "M3 4h18v5H3zM5 9v11h14V9M10 13h4",
  settings: "M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M16 4v4M10 10v4M18 16v4",
};

const ICON_COLORS: Record<keyof typeof ICONS, string> = {
  home: "bg-blue-100 text-blue-700",
  table: "bg-emerald-100 text-emerald-700",
  people: "bg-violet-100 text-violet-700",
  folder: "bg-amber-100 text-amber-700",
  history: "bg-teal-100 text-teal-700",
  archive: "bg-rose-100 text-rose-700",
  settings: "bg-slate-100 text-slate-600",
};

const LINKS = {
  PM: [["/pm", "Dashboard", "home"], ["/pm/users", "All Users", "table"], ["/pm/members", "Members", "people"], ["/pm/finished", "Finished Projects", "history"], ["/pm/archived", "Archived Accounts", "archive"], ["/pm/settings", "Settings", "settings"]],
  USER: [["/projects", "Dashboard", "home"], ["/my-projects", "My Projects", "folder"], ["/history", "Finished Projects", "history"], ["/settings", "Settings", "settings"]],
} as const;

export function Sidebar({ role, name, userId }: { role: "PM" | "USER"; name: string; userId: string }) {
  const path = usePathname();
  // /pm is the start of every PM link, so it only matches itself
  const active = (href: string) => path === href || (href !== "/pm" && path.startsWith(`${href}/`));

  return (
    <aside className="flex shrink-0 flex-col border-b border-slate-200 bg-white md:sticky md:top-0 md:h-screen md:w-64 md:border-r md:border-b-0">
      <div className="flex items-center gap-3 px-5 py-4 md:h-[4.5rem] md:border-b md:border-slate-100 md:py-0">
        {/* Brain Station 23's mark */}
        <img src="/bs23-logo.svg" alt="" width={36} height={36} className="h-9 w-9 shrink-0 rounded-full" />
        <span className="text-[17px] leading-none font-bold tracking-tight whitespace-nowrap text-slate-900"><span className="text-[#00a7e1]">BS</span> Project Tracker</span>
      </div>
      <nav className="flex flex-wrap gap-1 p-3 md:flex-col md:pt-5">
        {LINKS[role].map(([href, label, icon]) => (
          <Link
            key={href}
            href={href}
            aria-current={active(href) ? "page" : undefined}
            className={`relative flex items-center gap-3 rounded-lg px-3 py-2 text-[15px] font-bold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue-600/40 ${active(href) ? "bg-blue-50 text-blue-900 md:before:absolute md:before:inset-y-2 md:before:-left-3 md:before:w-1 md:before:rounded-r-full md:before:bg-blue-800" : "text-slate-800 hover:bg-slate-50 hover:text-slate-900"}`}
          >
            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${ICON_COLORS[icon]}`}>
              <svg aria-hidden viewBox="0 0 24 24" className="h-[18px] w-[18px] fill-none stroke-current" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d={ICONS[icon]} />
              </svg>
            </span>
            {label}
          </Link>
        ))}
      </nav>
      <form action={logout} className="border-t border-slate-100 p-3 md:mt-auto">
        <div className="flex items-center gap-3 px-2 py-1">
          <Avatar userId={userId} />
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-sm font-bold text-slate-900">{name}</span>
            <span className="block text-xs font-semibold text-slate-500">{role === "PM" ? "Manager" : "Member"}</span>
          </span>
          <button aria-label="Log out" title="Log out" className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-700">
            <svg aria-hidden viewBox="0 0 24 24" className="h-[18px] w-[18px] fill-none stroke-current" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5V3h4M16 17l5-5-5-5M21 12H9" />
            </svg>
          </button>
        </div>
      </form>
    </aside>
  );
}
