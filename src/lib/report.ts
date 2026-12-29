import ExcelJS from "exceljs";
import { db } from "./db";
import { getProjects } from "./projects";

/** The PM's Excel file: each project with its team size and Git link, then each person, then the totals. No dates. */
export async function buildReport() {
  const [running, finished, users] = await Promise.all([
    getProjects(),
    getProjects({ archived: true }),
    db.user.findMany({
      where: { role: "USER", archivedAt: null },
      include: { entries: { orderBy: [{ completedAt: { sort: "desc", nulls: "first" } }, { projectNameKey: "asc" }] } },
      orderBy: { fullName: "asc" },
    }),
  ]);

  const book = new ExcelJS.Workbook();
  const style = (sheet: ExcelJS.Worksheet) => {
    sheet.getRow(1).font = { bold: true };
    sheet.views = [{ state: "frozen", ySplit: 1 }];
    const line = { style: "thin", color: { argb: "FFBFBFBF" } } as const;
    sheet.eachRow((row) =>
      row.eachCell({ includeEmpty: true }, (cell) => {
        cell.alignment = { vertical: "middle", wrapText: true };
        cell.border = { top: line, left: line, bottom: line, right: line };
      }),
    );
  };

  const list = book.addWorksheet("Projects");
  list.columns = [
    { header: "No", width: 6 },
    { header: "Project name", width: 48 },
    { header: "Total members", width: 15 },
    { header: "Git link", width: 70 },
  ];
  // everyone who is or was on the project, also someone who finished their own part early
  const size = new Map<string, number>();
  for (const u of users) for (const e of u.entries) size.set(e.projectNameKey, (size.get(e.projectNameKey) ?? 0) + 1);
  // running ones first
  [...running, ...finished].forEach((p, i) => {
    const row = list.addRow([i + 1, p.name, size.get(p.key) ?? 0, p.gitLinks.join("\n")]);
    // a cell holds one clickable link, so several are written one under another as text
    if (p.gitLinks.length === 1) row.getCell(4).value = { text: p.gitLinks[0], hyperlink: p.gitLinks[0] };
  });
  style(list);
  list.getColumn(4).font = { color: { argb: "FF1D4ED8" }, underline: true };
  list.getCell("D1").font = { bold: true };

  const members = book.addWorksheet("Members");
  members.columns = [
    { header: "Name", width: 30 },
    { header: "BS ID", width: 12 },
    { header: "Total projects", width: 15 },
    { header: "Running", width: 10 },
    { header: "Finished", width: 10 },
    { header: "Project name", width: 48 },
    { header: "Status", width: 12 },
  ];
  // one row per project; the person's own cells are merged down their rows
  let row = 2;
  for (const u of users) {
    const open = u.entries.filter((e) => !e.completedAt).length;
    const person = [u.fullName, u.bsId, u.entries.length, open, u.entries.length - open];
    const projects = u.entries.length ? u.entries.map((e) => [e.projectName, e.completedAt ? "Finished" : "Running"]) : [["No projects yet", ""]];
    for (const p of projects) members.addRow([...person, ...p]);
    if (projects.length > 1) for (let c = 1; c <= person.length; c++) members.mergeCells(row, c, row + projects.length - 1, c);
    row += projects.length;
  }
  style(members);

  const total = book.addWorksheet("Total");
  total.columns = [{ header: "What", width: 28 }, { header: "Total", width: 12 }];
  total.addRows([
    ["Members", users.length],
    ["Projects", running.length + finished.length],
    ["Running projects", running.length],
    ["Finished projects", finished.length],
  ]);
  style(total);

  return book;
}
