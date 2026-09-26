import type { Metadata } from "next";
import { Inter, Amiri } from "next/font/google";
import "./globals.css";
import { IS_DEMO } from "@/lib/demo/mode";
import { DemoBanner } from "@/components/demo/demo-banner";
import { DemoWriteNotice } from "@/components/demo/demo-write-notice";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const amiri = Amiri({
  subsets: ["arabic"],
  weight: ["400", "700"],
  variable: "--font-amiri",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Haitian Creole Qur'an Meanings — Translation Review Platform",
  description:
    "Internal platform for producing, reviewing, approving, and exporting a Haitian Creole translation of the meanings of the Qur'an.",
  // The demo deployment must never compete with the real app in search results.
  ...(IS_DEMO ? { robots: { index: false, follow: false } } : {}),
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${amiri.variable}`}>
      <body className="min-h-screen bg-bg text-ink">
        <DemoBanner />
        <DemoWriteNotice isDemo={IS_DEMO} />
        {children}
      </body>
    </html>
  );
}
