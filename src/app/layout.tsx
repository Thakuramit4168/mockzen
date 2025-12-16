import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import "./globals.css";
import TopBanner from "@/components/TopBanner";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { TopBannerProvider } from "@/contexts/TopBannerContext";
import BodyWrapper from "@/components/BodyWrapper";

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Mockzen",
  description: "Mockzen App",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${montserrat.variable} antialiased`}
      >
        <TopBannerProvider>
          <TopBanner />
          <Navbar />
          <BodyWrapper>
            {children}
          </BodyWrapper>
          <Footer />
        </TopBannerProvider>
      </body>
    </html>
  );
}
