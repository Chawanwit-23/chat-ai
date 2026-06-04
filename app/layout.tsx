import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "StoryVerse AI",
  description: "เว็บ AI roleplay สร้างจักรวาล ตัวละคร และ NPC",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  );
}
