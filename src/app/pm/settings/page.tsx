import { PasswordCard } from "@/components/password-card";
import { PhotoCard } from "@/components/photo-card";
import { requirePm } from "@/lib/guard";

export default async function PmSettingsPage() {
  const pm = await requirePm();
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1>Settings</h1>
      <PhotoCard userId={pm.id} />
      <PasswordCard />
    </div>
  );
}
