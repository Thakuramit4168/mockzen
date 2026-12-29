import type { Metadata } from "next";
import InterviewRoom from "@/components/InterviewRoom";
import { getReport, listAttempts } from "@/lib/attempts";
import { getUser } from "@/lib/auth";

export const metadata: Metadata = { title: "AI interview" };

export default async function Page({ searchParams }: { searchParams: Promise<{ attempt?: string }> }) {
  const user = await getUser(), { attempt: wanted } = await searchParams;
  // Only Mockzen's own full mocks open the interview.
  const full = user ? (await listAttempts(user.id)).filter((a) => a.examId && a.cutoff) : [];
  const passed = full.filter((a) => a.qualified), attempt = passed.find((a) => a.id === wanted) ?? passed[0];
  const best = full.toSorted((x, y) => x.cutoff!.value - x.score - (y.cutoff!.value - y.score))[0];
  return <InterviewRoom attempt={attempt} best={best} report={attempt && user ? await getReport(attempt.id, user.id) : null} />;
}
