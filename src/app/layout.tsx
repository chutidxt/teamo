import type { Metadata } from "next";
import { IBM_Plex_Sans_Thai, Manrope } from "next/font/google";

import "./globals.css";

const thai = IBM_Plex_Sans_Thai({
  variable: "--font-thai",
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
});

const display = Manrope({
  variable: "--font-display",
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
        {children}
      </body>
    </html>
  );
}
