import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import "./globals.css";

const montserrat = Montserrat({ variable: "--font-montserrat", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "MockZen: SBI PO and Clerk mock tests", template: "%s | MockZen" },
  description: "Full-length and section-wise SBI PO and SBI Clerk mock tests with real timing, negative marking and cut-offs, plus an AI interview when you qualify.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className={`${montserrat.variable} antialiased`}>{children}</body>
    </html>
  );
}
