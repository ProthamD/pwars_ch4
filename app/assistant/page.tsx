import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import AssistantClient from "@/components/chat/AssistantClient";

/**
 * AI Assistant page — chat interface with Groq AI.
 */
export default async function AssistantPage() {
  const session = await auth();
  if (!session) redirect("/login");
  return <AssistantClient session={session} />;
}
