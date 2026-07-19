import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import AnnouncementsClient from "@/components/announcements/AnnouncementsClient";

export const metadata = {
  title: "Multilingual Announcements — StadiumIQ",
  description: "Accessible audio announcements in 10+ languages for FIFA World Cup 2026 venues — powered by Web Speech API",
};

export default async function AnnouncementsPage() {
  const session = await auth();
  if (!session) redirect("/login");
  return <AnnouncementsClient session={session} />;
}
