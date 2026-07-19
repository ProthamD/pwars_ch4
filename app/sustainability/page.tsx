import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import SustainabilityClient from "@/components/sustainability/SustainabilityClient";

export const metadata = { title: "Sustainability — StadiumIQ", description: "Track your carbon footprint at FIFA World Cup 2026" };

export default async function SustainabilityPage() {
  const session = await auth();
  if (!session) redirect("/login");
  return <SustainabilityClient session={session}/>;
}
