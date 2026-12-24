export function Logo({ large }: { large?: boolean }) {
  return (
    <span className="inline-flex items-center gap-3">
      {/* Brain Station 23's mark */}
      <img src="/bs23-logo.svg" alt="Brain Station 23" width={40} height={40} className={`shrink-0 ${large ? "h-10 w-10" : "h-9 w-9"}`} />
      <span className={`leading-none font-bold tracking-tight whitespace-nowrap text-slate-900 ${large ? "text-[1.7rem]" : "text-lg"}`}><span className="text-[#00a7e1]">BS</span> Project Tracker</span>
    </span>
  );
}

const ICONS = ["M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7M18 14.5a7 7 0 0 1 4 6.5", "M3 6h6l2 2h10v11H3z", "M5 13l4 4L19 7"];

// soft tints, one per box
const TONES = [
  ["border-blue-200 bg-blue-50", "text-blue-800", "bg-blue-100 text-blue-700"],
  ["border-emerald-200 bg-emerald-50", "text-emerald-800", "bg-emerald-100 text-emerald-700"],
  ["border-violet-200 bg-violet-50", "text-violet-800", "bg-violet-100 text-violet-700"],
];

export function Stats({ items }: { items: (readonly (string | number)[])[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {items.map(([label, value], i) => {
        // a people count gets the people icon, the last box a tick, the rest a folder
        const icon = /people/i.test(String(label)) ? ICONS[0] : /finished|completed/i.test(String(label)) ? ICONS[2] : ICONS[1];
        return (
          <div key={label} className={`card flex items-center justify-between gap-3 rounded-xl px-4 py-2.5 ${TONES[i % 3][0]}`}>
            <div>
              <p className="text-xs font-semibold text-slate-500">{label}</p>
              <p className={`text-xl font-bold tabular-nums ${TONES[i % 3][1]}`}>{value}</p>
            </div>
            <span aria-hidden className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${TONES[i % 3][2]}`}>
              <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={icon} /></svg>
            </span>
          </div>
        );
      })}
    </div>
  );
}
