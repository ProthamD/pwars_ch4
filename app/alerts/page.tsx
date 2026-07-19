import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import AlertsClient from "@/components/alerts/AlertsClient";

/**
 * Alerts page — real-time stadium operational alerts.
 */
export default async function AlertsPage() {
  const session = await auth();
  if (!session) redirect("/login");
  return <AlertsClient session={session} />;
}
