import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "StadiumIQ — FIFA World Cup 2026 Smart Stadium Assistant",
  description:
    "AI-powered stadium operations platform for FIFA World Cup 2026. Helping fans, organizers, volunteers, and venue staff with navigation, crowd management, multilingual support, and real-time decision intelligence.",
  keywords: "FIFA World Cup 2026, stadium assistant, GenAI, crowd management, navigation, multilingual",
  authors: [{ name: "StadiumIQ" }],
  openGraph: {
    title: "StadiumIQ — FIFA World Cup 2026",
    description: "Smart GenAI stadium operations platform",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
