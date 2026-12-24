import { db } from "@/lib/db";
import { currentUser } from "@/lib/guard";

/** Any logged-in person may see anyone's picture. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await currentUser())) return new Response(null, { status: 401 });
  const { id } = await params;
  const user = await db.user.findUnique({ where: { id }, select: { fullName: true, avatar: true } });
  if (!user) return new Response(null, { status: 404 });

  const initial = user.fullName.trim().slice(0, 1).toUpperCase().replace(/[<>&]/g, "");
  // asked again each time, so a new picture shows at once; unchanged ones are not re-sent
  const etag = `"${user.avatar ? user.avatar.updatedAt.getTime() : `c-${encodeURIComponent(user.fullName)}`}"`;
  const headers = { "Cache-Control": "private, no-cache", ETag: etag, "X-Content-Type-Options": "nosniff" };
  if (request.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers });
  if (user.avatar) return new Response(user.avatar.data, { headers: { ...headers, "Content-Type": "image/jpeg" } });
  const hue = [...user.fullName].reduce((sum, c) => sum + c.charCodeAt(0) * 37, 0) % 360;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="hsl(${hue} 75% 90%)"/><text x="32" y="33" font-family="Segoe UI, sans-serif" font-size="28" font-weight="700" fill="hsl(${hue} 60% 30%)" text-anchor="middle" dominant-baseline="middle">${initial}</text></svg>`;
  return new Response(svg, { headers: { ...headers, "Content-Type": "image/svg+xml" } });
}
