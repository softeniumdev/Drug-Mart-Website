import type { Metadata } from "next";
import { Suspense } from "react";
import { Manrope } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-manrope",
});

export const metadata: Metadata = {
  title: "Drug Mart — Online Pharmacy & Healthcare Store",
  description:
    "Order authentic medicines, surgical devices, and healthcare essentials online with prescription upload and fast doorstep delivery.",
  icons: {
    icon: [
      { url: "/app-icon.png", type: "image/png", sizes: "64x64" },
    ],
    shortcut: "/app-icon.png",
    apple: "/apple-touch-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${manrope.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-[#F7F6F4] text-[#212121] font-sans">
        <Suspense fallback={<div className="h-[116px] w-full bg-white shadow-sm" />}>
          <Navbar />
        </Suspense>
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
