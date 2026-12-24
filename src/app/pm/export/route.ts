import ExcelJS from "exceljs";
import { currentUser } from "@/lib/guard";
import { pmRows } from "@/lib/pm";
import { today } from "@/lib/shared";

export async function GET(request: Request) {
  const user = await currentUser();
  if (user?.role !== "PM") return new Response("Not allowed", { status: 403 });

  // Active projects only, whichever tab the button was pressed on.
  const rows = await pmRows(Object.fromEntries(new URL(request.url).searchParams), false);

  const book = new ExcelJS.Workbook();
  const sheet = book.addWorksheet("Projects");
  sheet.columns = [
    { header: "Name", key: "name", width: 28 },
    { header: "Project name", key: "project", width: 32 },
    { header: "Start date", key: "startDate", width: 14, style: { numFmt: "yyyy-mm-dd" } },
    { header: "Last date", key: "lastDate", width: 14, style: { numFmt: "yyyy-mm-dd" } },
  ];
  sheet.addRows(rows);
  // one Name cell per person, spanning their projects
  for (let start = 0, i = 1; i <= rows.length; i++) {
    if (i < rows.length && rows[i].userId === rows[start].userId) continue;
    if (i - start > 1) sheet.mergeCells(start + 2, 1, i + 1, 1); // row 1 is the header
    start = i;
  }
  sheet.getColumn("name").alignment = { vertical: "top" };
  sheet.getRow(1).font = { bold: true };

  return new Response(await book.xlsx.writeBuffer(), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="BS-Projects-${today()}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
