import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LeadFlow | Agency & Freelance CRM Analytics",
  description:
    "Premium dark SaaS CRM analytics dashboard powered by Next.js, Recharts, and live Google Sheets data.",
  icons: {
    icon: "/leadflow-logo.svg",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className="min-h-full bg-[#0B0B0D] text-slate-100">{children}</body>
    </html>
  );
}
