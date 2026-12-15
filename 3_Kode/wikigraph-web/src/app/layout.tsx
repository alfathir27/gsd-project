import type { Metadata } from "next";
import { Caveat, Plus_Jakarta_Sans, Urbanist } from "next/font/google";
import "katex/dist/katex.min.css";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";

const display = Urbanist({ variable: "--font-display", subsets: ["latin"], weight: ["600", "700", "800", "900"] });
const body = Plus_Jakarta_Sans({ variable: "--font-body", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const hand = Caveat({ variable: "--font-hand", subsets: ["latin"], weight: ["600"] });

export const metadata: Metadata = {
  title: "WikiGraph Live",
  description: "Dashboard yang menggambar graf editor dan halaman Wikimedia dari suntingan yang masuk saat itu juga, dengan skor kemungkinan bot dari model GraphSAGE.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${display.variable} ${body.variable} ${hand.variable} antialiased`}>
      <body className="relative min-h-screen text-ink">
        <SiteHeader />
        {children}
        <footer className="relative mx-auto max-w-[1360px] px-5 pb-10 pt-6 text-sm text-slate md:px-8">
          Kelompok 11, kelas 2024C, Graf Sains Data. Data suntingan dari Wikimedia EventStreams.
        </footer>
      </body>
    </html>
  );
}
