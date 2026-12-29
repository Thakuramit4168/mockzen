import { query } from "@/lib/db";
import { fail, readBody, signedIn } from "@/lib/http";
import { DraftShape, problems } from "@/lib/mock";
import { ownMock } from "@/lib/mocks-db";

type Context = { params: Promise<{ id: string }> };
const missing = () => fail(404, "That mock was not found.");

/** Saves the editor. A live mock only accepts changes that keep it complete. */
export const PUT = (req: Request, { params }: Context) =>
  signedIn(async (user) => {
    const { id } = await params, m = await ownMock(id, user.id);
    if (!m) return missing();
    const p = DraftShape.safeParse(await readBody(req));
    if (!p.success) return fail(400, `This could not be saved: ${p.error.issues[0].path.join(" ")}: ${p.error.issues[0].message}`);
    const d = p.data, issue = m.published ? problems(d)[0] : undefined;
    if (issue) return fail(409, `Not saved, because this mock is live. ${issue.text}.`, "live");
    await query("update mocks set title = $3, listed = $4, opens_at = $5, closes_at = $6, draft = $7, updated_at = now() where id = $1 and teacher_id = $2", [id, user.id, d.title.trim(), d.listed, d.opensAt, d.closesAt, JSON.stringify(d)]);
    return Response.json({ ok: true });
  });

export const PATCH = (req: Request, { params }: Context) =>
  signedIn(async (user) => {
    const { id } = await params, m = await ownMock(id, user.id);
    if (!m) return missing();
    const publish = ((await readBody(req)) as { published?: unknown } | null)?.published === true;
    const issue = publish ? problems(m.draft)[0] : undefined;
    if (issue) return fail(409, `${issue.text}.`);
    await query("update mocks set published = $3 where id = $1 and teacher_id = $2", [id, user.id, publish]);
    return Response.json({ published: publish });
  });

export const DELETE = (_req: Request, { params }: Context) =>
  signedIn(async (user) => {
    const [gone] = await query<{ id: string }>("delete from mocks where id = $1 and teacher_id = $2 returning id", [(await params).id, user.id]);
    return gone ? Response.json({ ok: true }) : missing();
  });
