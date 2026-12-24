import type { Metadata } from "next";
import { Instrument_Serif, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { ContentGuard } from "@/components/ContentGuard";
import { TermsGate } from "@/components/TermsGate";
import { SiteBackground } from "@/components/SiteBackground";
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
  title: "AxiomOA | Placement OA questions, solved on video",
  description:
    "Online assessment questions asked by companies at campus placements, with solutions, video walkthroughs, MCQs and an OA calendar.",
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
      <body className="liquid-canvas isolate text-slate-100 antialiased selection:bg-[#67D4F1]/25 selection:text-white">
        <SiteBackground />
        <ContentGuard user={user} />
        <Navbar user={user} />
        <main className="min-h-[calc(100vh-132px)]">{children}</main>
        {/* Last, because its "Terms" link is the page footer. The notice itself covers the screen. */}
        <TermsGate />
      </body>
    </html>
  );
}
