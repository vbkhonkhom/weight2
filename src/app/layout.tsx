import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SessionProvider } from "@/providers/session-provider";
import { cn } from "@/lib/utils";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "WTH Fitness App",
  description:
    "ระบบบันทึกและประเมินผลสมรรถภาพทางกายตามเกณฑ์กรมพลศึกษา",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th">
      <body
        className={cn(
          geistSans.variable,
          geistMono.variable,
          "bg-surface text-primary antialiased",
        )}
      >
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}
