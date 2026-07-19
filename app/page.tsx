import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

/**
 * Root page — redirects authenticated users to dashboard, others to login.
 */
export default async function HomePage() {
  const session = await auth();
  if (session) redirect("/dashboard");
  else redirect("/login");
}
