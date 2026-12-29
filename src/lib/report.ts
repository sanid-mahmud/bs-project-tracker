import ExcelJS from "exceljs";
import { db } from "./db";
import { getProjects } from "./projects";

/** The PM's Excel file: the totals, who did which projects, and the list of projects. No dates. */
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
    sheet.eachRow((row) => (row.alignment = { vertical: "top", wrapText: true }));
  };

  const total = book.addWorksheet("Total");
  total.columns = [{ header: "What", width: 28 }, { header: "Total", width: 12 }];
  total.addRows([
    ["Members", users.length],
    ["Projects", running.length + finished.length],
    ["Running projects", running.length],
    ["Finished projects", finished.length],
  ]);
  style(total);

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

  const list = book.addWorksheet("Project list");
  list.columns = [
    { header: "No", width: 6 },
    { header: "Project name", width: 48 },
    { header: "Status", width: 12 },
    { header: "Total members", width: 15 },
    { header: "Members", width: 60 },
  ];
  // everyone who is or was on the project, also someone who finished their own part early
  const team = new Map<string, string[]>();
  for (const u of users) for (const e of u.entries) team.set(e.projectNameKey, [...(team.get(e.projectNameKey) ?? []), u.fullName]);
  const all = [...running.map((p) => [p, "Running"] as const), ...finished.map((p) => [p, "Finished"] as const)];
  all.forEach(([p, status], i) => {
    const names = team.get(p.key) ?? [];
    list.addRow([i + 1, p.name, status, names.length, names.join(", ")]);
  });
  style(list);

  return book;
}
