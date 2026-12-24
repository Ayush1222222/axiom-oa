import type { Metadata } from "next";
import { Instrument_Serif, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { ContentGuard } from "@/components/ContentGuard";
import { TermsGate } from "@/components/TermsGate";
import { getCurrentUser } from "@/lib/auth";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
});

export const metadata: Metadata = {
  title: "AxiomOA — Placement DSA & 3Blue1Brown Manim Studio",
  description:
    "Curated placement OA archive with a live multi-language DSA judge, MCQs, OA calendar, and 3Blue1Brown Manim visual walkthroughs.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getCurrentUser();

  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable} dark`}
    >
      <body className="liquid-canvas text-slate-100 antialiased selection:bg-[#67D4F1]/25 selection:text-white">
        <TermsGate />
        <ContentGuard user={user} />
        <Navbar user={user} />
        <main className="min-h-[calc(100vh-76px)]">{children}</main>
      </body>
    </html>
  );
}
