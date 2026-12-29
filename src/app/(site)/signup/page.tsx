import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import { getUser, home } from "@/lib/auth";

export const metadata: Metadata = { title: "Create account" };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; role?: string }> }) {
  const user = await getUser(), { next, role } = await searchParams;
  if (user) redirect(home(user));
  return <AuthForm key={role} mode="signup" next={next} startRole={role === "teacher" ? "teacher" : "candidate"} />;
}
