import type { Metadata } from "next";
import { notFound } from "next/navigation";
import MockEditor from "@/components/MockEditor";
import { requireUser } from "@/lib/auth";
import { ownMock } from "@/lib/mocks-db";

export const metadata: Metadata = { title: "Edit mock" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, user = await requireUser(`/teach/mocks/${id}`, "teacher"), m = await ownMock(id, user.id);
  if (!m) notFound();
  return <MockEditor key={id} id={id} code={m.code} live={m.published} initial={m.draft} />;
}
