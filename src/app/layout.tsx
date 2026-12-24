import type { Metadata } from "next";
import { Bell } from "@/components/bell";
import { Sidebar } from "@/components/sidebar";
import { currentUser } from "@/lib/guard";
import { notices } from "@/lib/notifications";
import "./globals.css";

export const metadata: Metadata = { title: "BS Project Tracker" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  const items = user ? await notices(user) : [];
  return (
    <html lang="en">
      <body>
        <div className="flex min-h-screen flex-col md:flex-row">
          {user && <Sidebar role={user.role} name={user.fullName} userId={user.id} />}
          <main className="min-w-0 flex-1 px-4 py-5 md:px-8">
            <div className="mx-auto max-w-7xl">
              {/* floated, so it shares the first row with the page heading */}
              {user && <div className="float-right ml-3"><Bell items={items} /></div>}
              {children}
            </div>
          </main>
        </div>
      </body>
    </html>
  );
}
