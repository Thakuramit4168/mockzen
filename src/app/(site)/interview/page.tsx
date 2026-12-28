import type { Metadata } from "next";
import InterviewRoom from "@/components/InterviewRoom";

export const metadata: Metadata = { title: "AI interview" };

export default async function Page({ searchParams }: { searchParams: Promise<{ attempt?: string }> }) {
  return <InterviewRoom wanted={(await searchParams).attempt} />;
}
