import type { Metadata } from "next";
import Link from "next/link";
import Band from "@/components/Band";
import ResultsList from "@/components/ResultsList";
import { listAttempts } from "@/lib/attempts";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "My results" };

export default async function Page() {
  const list = await listAttempts((await requireUser("/results")).id);
  return (
    <>
      <Band title="My results" facts={[["Tests finished", list.length], ["Cleared", list.filter((a) => a.qualified && a.cutoff).length]]} />
      <div className="wrap py-6">
        {list.length ? (
          <div className="panel"><ResultsList list={list} /></div>
        ) : (
          <div className="panel">
            <h2 className="t-panel">No attempts yet</h2>
            <p className="mt-2 max-w-lg">Finish a mock and your score, cut-off check and solutions will appear here. A 20-minute section test is a good first step.</p>
            <Link href="/mocks" className="key mt-6">Choose a mock</Link>
          </div>
        )}
      </div>
    </>
  );
}
