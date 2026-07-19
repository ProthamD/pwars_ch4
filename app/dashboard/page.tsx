import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import DashboardClient from "@/components/dashboard/DashboardClient";

/**
 * Dashboard page — persona-aware server component.
 * Fetches session server-side and passes to client component.
 */
export default async function DashboardPage() {
  const session = await auth();
  if (!session) redirect("/login");

  return <DashboardClient session={session} />;
}
