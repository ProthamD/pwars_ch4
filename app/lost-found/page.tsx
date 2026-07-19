import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import LostFoundClient from "@/components/lost-found/LostFoundClient";

export const metadata = { title: "Lost & Found — StadiumIQ", description: "AI-powered lost item matching at FIFA World Cup 2026 venues" };

export default async function LostFoundPage() {
  const session = await auth();
  if (!session) redirect("/login");
  return <LostFoundClient session={session}/>;
}
