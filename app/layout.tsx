import { Suspense } from "react";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { LangProvider } from "./context/LangContext";
import { ApartmentProvider } from "./context/ApartmentContext";
import BottomNav from "@/components/BottomNav";

import "./globals.css";

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Dimanov Apartments",
  description: "Guest Information Portal",
  openGraph: {
    title: "Dimanov Apartments",
    description: "Guest Information Portal",
    url: "https://guest-info-nu.vercel.app/",
    images: [
      {
        url: "https://guest-info-nu.vercel.app/og-image.jpg",
        width: 1200,
        height: 630,
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body className="flex min-h-dvh flex-col pb-24">
        <Suspense fallback={null}>
          <ThemeProvider attribute="class" defaultTheme="system">
            <LangProvider>
              <ApartmentProvider>
                {children}
                <BottomNav />
              </ApartmentProvider>
            </LangProvider>
          </ThemeProvider>
        </Suspense>
      </body>
    </html>
  );
}
