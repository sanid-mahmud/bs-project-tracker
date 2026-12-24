import { redirect } from "next/navigation";
import { requireLogin } from "@/lib/guard";

export default async function Home() {
  const user = await requireLogin();
  redirect(user.role === "PM" ? "/pm" : "/projects");
}
