import { currentUser } from "@/lib/guard";
import { buildReport } from "@/lib/report";
import { today } from "@/lib/shared";

export async function GET() {
  const user = await currentUser();
  if (user?.role !== "PM") return new Response("Not allowed", { status: 403 });

  // always everyone and every project, whatever is being searched on the page
  const book = await buildReport();

  return new Response(await book.xlsx.writeBuffer(), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="BS-Projects-${today()}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
