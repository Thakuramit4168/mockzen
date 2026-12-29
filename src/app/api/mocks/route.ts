import { newId } from "@/lib/auth";
import { query } from "@/lib/db";
import { fail, readBody, signedIn } from "@/lib/http";
import { blankDraft } from "@/lib/mock";
import { newCode, ownMock } from "@/lib/mocks-db";

/** Creates an empty mock, or a copy of one the teacher already has. */
export const POST = (req: Request) =>
  signedIn(async (user) => {
    if (user.role !== "teacher") return fail(403, "Only teacher accounts can create mocks.");
    const [{ n }] = await query<{ n: number }>("select count(*)::int as n from mocks where teacher_id = $1", [user.id]);
    if (n >= 200) return fail(409, "You have reached 200 mocks. Delete one you no longer need.");
    const from = ((await readBody(req)) as { copy?: unknown } | null)?.copy;
    let draft = blankDraft();
    if (from) {
      const source = await ownMock(String(from), user.id);
      if (!source) return fail(404, "That mock was not found.");
      draft = { ...source.draft, title: `${source.draft.title || "Untitled"} (copy)`.slice(0, 120) };
    }
    for (let i = 0; i < 5; i++) {
      const [m] = await query<{ id: string }>(
        "insert into mocks (id, teacher_id, code, title, listed, opens_at, closes_at, draft) values ($1, $2, $3, $4, $5, $6, $7, $8) on conflict (code) do nothing returning id",
        [newId(), user.id, newCode(), draft.title, draft.listed, draft.opensAt, draft.closesAt, JSON.stringify(draft)],
      );
      if (m) return Response.json({ id: m.id });
    }
    return fail(500, "A test code could not be created. Try again.");
  });
