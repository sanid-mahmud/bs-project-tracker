"use client";

import { useState } from "react";
import { removePhoto, savePhoto } from "@/app/actions/avatar";
import { Avatar } from "./avatar";

const SIZE = 256;

/** Cuts the middle square out of the chosen file and shrinks it, so only a small JPEG is uploaded. */
async function shrink(file: File) {
  const image = await createImageBitmap(file);
  const side = Math.min(image.width, image.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, SIZE, SIZE);
  context.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
  return canvas.toDataURL("image/jpeg", 0.85);
}

export function PhotoCard({ userId }: { userId: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(work: () => Promise<{ error?: string } | void>) {
    setBusy(true);
    setError("");
    try {
      const result = await work();
      // a full reload, so every place showing the picture fetches it again
      if (!result?.error) return window.location.reload();
      setError(result.error);
    } catch {
      setError("Choose a JPG, PNG or WebP picture");
    }
    setBusy(false);
  }

  return (
    <section className="card space-y-3">
      <h2>Profile picture</h2>
      <div className="flex items-center gap-4">
        <Avatar userId={userId} className="h-20 w-20 border border-slate-200" />
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <label className={`btn !mb-0 !text-white ${busy ? "pointer-events-none opacity-50" : ""}`}>
              {busy ? "Saving…" : "Upload picture"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                disabled={busy}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) run(async () => savePhoto(await shrink(file)));
                }}
              />
            </label>
            <button type="button" className="btn-light" disabled={busy} onClick={() => run(removePhoto)}>Remove</button>
          </div>
          <p className="text-xs text-slate-500">Everyone who logs in can see it.</p>
          {error && <p className="text-sm text-red-700">{error}</p>}
        </div>
      </div>
    </section>
  );
}
