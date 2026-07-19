import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import AccessibilityClient from "@/components/accessibility/AccessibilityClient";

export const metadata = {
  title: "Accessibility Scanner — StadiumIQ",
  description: "WCAG 2.1 AA compliance scanner with AI-powered fix suggestions for FIFA World Cup 2026 stadium operations",
};

export default async function AccessibilityPage() {
  const session = await auth();
  if (!session) redirect("/login");
  return <AccessibilityClient session={session} />;
}
