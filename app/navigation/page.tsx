import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import NavigationClient from "@/components/navigation/NavigationClient";

/**
 * Navigation page — stadium wayfinding with AI assistance.
 */
export default async function NavigationPage() {
  const session = await auth();
  if (!session) redirect("/login");
  return <NavigationClient session={session} />;
}
