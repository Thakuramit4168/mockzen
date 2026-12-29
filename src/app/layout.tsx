import type { Metadata } from "next";
import { Anek_Latin } from "next/font/google";
import "./globals.css";

// The width axis gives headlines their broad cut.
const anek = Anek_Latin({ variable: "--font-anek", subsets: ["latin"], axes: ["wdth"] });

export const metadata: Metadata = {
  title: { default: "MockZen: SBI PO and Clerk mock tests", template: "%s | MockZen" },
  description: "Full-length and section-wise SBI PO and SBI Clerk mock tests with real timing, negative marking and cut-offs, plus an AI interview when you qualify.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className={`${anek.variable} antialiased`}>{children}</body>
    </html>
  );
}
