import type { Metadata } from "next";
import { IBM_Plex_Sans_Thai, Manrope } from "next/font/google";

import "./globals.css";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

const thai = IBM_Plex_Sans_Thai({
  variable: "--font-thai",
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
});

const display = Manrope({
  variable: "--font-latin",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Teamo — เจอทีมที่ใช่ ให้โปรเจกต์ไปได้ไกล",
    template: "%s | Teamo",
  },
  description:
    "พื้นที่สำหรับนักศึกษา KMUTT เพื่อค้นหาโปรเจกต์ ตำแหน่ง และเพื่อนร่วมทีมที่เหมาะสม",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th">
      <body className={`${thai.variable} ${display.variable} antialiased`}>
        <a
          href="#main"
          className="bg-primary text-primary-foreground fixed top-2 left-2 z-50 -translate-y-20 rounded-lg px-5 py-3 focus:translate-y-0"
        >
          ข้ามไปเนื้อหา
        </a>
        <SiteHeader />
        {children}
        <footer className="mt-20 border-t">
          <div className="text-muted-foreground mx-auto flex max-w-6xl flex-wrap justify-between gap-4 px-5 py-8 text-sm lg:px-8">
            <p>
              <span className="text-primary font-semibold">teamo.</span>{" "}
              พื้นที่เริ่มต้นของทีมที่ใช่ · KMUTT
            </p>
            <Link href="/projects" className="hover:text-primary">
              ไปหาโปรเจกต์ที่สนใจ ↗
            </Link>
          </div>
        </footer>
      </body>
    </html>
  );
}
