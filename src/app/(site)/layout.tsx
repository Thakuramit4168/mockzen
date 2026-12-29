import { ViewTransition } from "react";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import { getUser } from "@/lib/auth";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar user={user && { name: user.name, email: user.email, role: user.role }} />
      <main className="flex-1"><ViewTransition>{children}</ViewTransition></main>
      <Footer />
    </div>
  );
}
