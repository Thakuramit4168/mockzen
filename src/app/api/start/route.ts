import { newId } from "@/lib/auth";
import { query } from "@/lib/db";
import { fail, readBody, signedIn } from "@/lib/http";
import { publicMock } from "@/lib/mock";
import { closedReason, mockByCode } from "@/lib/mocks-db";

/** Opens an attempt on a teacher's mock, or returns the one already open. Questions are sent only from here. */
export const POST = (req: Request) =>
  signedIn(async (user) => {
    const code = ((await readBody(req)) as { code?: unknown } | null)?.code;
    const m = typeof code === "string" ? await mockByCode(code) : null;
    if (!m) return fail(404, "No mock has that code.");
    const open = () => query<{ id: string; ms: number }>("select id, (extract(epoch from now() - started_at) * 1000)::float8 as ms from attempts where user_id = $1 and mock_id = $2 and submitted_at is null", [user.id, m.id]);
    let [a] = await open();
    if (!a) {
      const [{ used }] = await query<{ used: number }>("select count(*)::int as used from attempts where user_id = $1 and mock_id = $2", [user.id, m.id]);
      const reason = closedReason(m, user.id, used);
      if (reason) return fail(403, reason === "opens" ? "This mock is not open yet." : reason);
      await query("insert into attempts (id, user_id, mock_id, title) values ($1, $2, $3, $4) on conflict do nothing", [newId(), user.id, m.id, m.draft.title || "Untitled mock"]);
      [a] = await open();
    }
    return Response.json({ attemptId: a.id, elapsed: a.ms, strict: m.draft.strict, paper: publicMock(m.draft) });
  });
