import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ResultView from "@/components/ResultView";
import { getAttempt } from "@/lib/attempts";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Result" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, user = await requireUser(`/results/${id}`);
  const a = await getAttempt(id, user);
  if (!a) notFound();
  return <ResultView a={a} />;
}
