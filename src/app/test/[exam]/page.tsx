import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ExamRunner from "@/components/ExamRunner";
import { requireUser } from "@/lib/auth";
import { buildPaper, publicPaper } from "@/lib/paper";
import type { SectionId } from "@/lib/types";

interface Props {
  params: Promise<{ exam: string }>;
  searchParams: Promise<{ section?: string; set?: string }>;
}

/** /test/po-prelims is the full mock; ?section=quant&set=2 is a section test. */
async function load({ params, searchParams }: Props) {
  const { exam } = await params, { section, set } = await searchParams;
  return buildPaper(exam, (section as SectionId | undefined) ?? null, section ? Number(set ?? 1) : 0);
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const paper = await load(props);
  return { title: paper ? publicPaper(paper).title : "Mock not found" };
}

export default async function TestPage(props: Props) {
  const paper = await load(props);
  if (!paper) notFound();
  const p = publicPaper(paper);
  const user = await requireUser(`/test/${p.examId}${p.sectionId ? `?section=${p.sectionId}&set=${p.set}` : ""}`);
  return <ExamRunner key={`${p.examId}:${p.sectionId}:${p.set}`} paper={p} userId={user.id} />;
}
