import { NoticeItems } from "@/components/bell";
import { requireLogin } from "@/lib/guard";
import { notices } from "@/lib/notifications";

export default async function NotificationsPage() {
  const user = await requireLogin();
  const items = await notices(user, true);
  return (
    <div className="max-w-3xl">
      <h1>All notifications</h1>
      <p className="mt-1 text-sm text-slate-500">{items.length} in total, newest first.</p>
      <div className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-white">
        {items.length ? (
          <ul className="divide-y divide-slate-100">
            <NoticeItems items={items} />
          </ul>
        ) : (
          <p className="px-4 py-8 text-center text-sm text-slate-500">No notifications yet.</p>
        )}
      </div>
    </div>
  );
}
