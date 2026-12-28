import type { Metadata } from "next";
import ResultView from "@/components/ResultView";

export const metadata: Metadata = { title: "Result" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <ResultView id={(await params).id} />;
}
