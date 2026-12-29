import type { Metadata } from "next";
import Link from "next/link";
import { TeacherExam } from "@/components/ExamRunner";
import JoinCode from "@/components/JoinCode";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { closedReason, mockByCode } from "@/lib/mocks-db";

export const metadata: Metadata = { title: "Mock test" };

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params, user = await requireUser(`/mock/${code}`);
  const m = await mockByCode(code), owner = m?.teacher_id === user.id;
  if (!m || (!m.published && !owner))
    return (
      <main className="grid min-h-dvh place-items-center bg-violet p-6">
        <div className="w-full max-w-xl rounded-2xl bg-white p-8 text-ink">
          <h1 className="t-panel">{m ? "This mock is not open yet" : "No mock has that code"}</h1>
          <p className="mt-3 mb-7 text-body">{m ? "Your teacher has not published it. Try again later." : "Check the six letters and numbers with your teacher. Codes never use 0, O, 1, I or L."}</p>
          <JoinCode />
          <Link href="/mocks" className="mt-6 inline-block py-2 font-semibold text-violet hover:underline">See all mock tests</Link>
        </div>
      </main>
    );
  const [{ used, open }] = await query<{ used: number; open: boolean }>("select count(*) filter (where submitted_at is not null)::int as used, coalesce(bool_or(submitted_at is null), false) as open from attempts where user_id = $1 and mock_id = $2", [user.id, m.id]);
  const d = m.draft;
  return (
    <TeacherExam
      info={{
        code: m.code, title: d.title || "Untitled mock", description: d.description, teacher: m.teacher, negative: d.negative, open,
        rows: d.sections.map((s) => ({ id: s.id, name: s.name, count: s.questions.length, marks: s.each * s.questions.length, minutes: s.minutes })),
        closed: closedReason(m, user.id, used), opensAt: d.opensAt,
        notes: owner
          ? ["This is your own mock. Your attempts are not counted in its results."]
          : [d.maxAttempts ? `You have ${Math.max(0, d.maxAttempts - used)} of ${d.maxAttempts} attempts left.` : "You can take this mock more than once.", "Your teacher will see your name, email, answers and score."],
      }}
    />
  );
}
