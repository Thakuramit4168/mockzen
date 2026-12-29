import { z } from "zod";
import { allow, checkPassword, dropOtherSessions, hashPassword, signOut } from "@/lib/auth";
import { query } from "@/lib/db";
import { fail, readBody, signedIn } from "@/lib/http";

const Change = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(60, "Use a shorter name."),
  current: z.string().max(200),
  next: z.union([z.literal(""), z.string().min(8, "Use at least 8 characters for the new password.").max(200)]),
});

async function confirmed(userId: string, password: string) {
  if (!(await allow(`confirm:${userId}`, 10, 900))) return false;
  const [u] = await query<{ password_hash: string }>("select password_hash from users where id = $1", [userId]);
  return checkPassword(password, u?.password_hash);
}

export const PATCH = (req: Request) =>
  signedIn(async (user) => {
    const p = Change.safeParse(await readBody(req));
    if (!p.success) return fail(400, p.error.issues[0].message);
    if (p.data.next) {
      if (!(await confirmed(user.id, p.data.current))) return fail(403, "Your current password is not correct.");
      await query("update users set password_hash = $2 where id = $1", [user.id, await hashPassword(p.data.next)]);
      await dropOtherSessions(user.id);
    }
    await query("update users set name = $2 where id = $1", [user.id, p.data.name]);
    return Response.json({ ok: true });
  });

/** Removes the account with its attempts, and for a teacher, their mocks. */
export const DELETE = (req: Request) =>
  signedIn(async (user) => {
    const body = (await readBody(req)) as { current?: unknown } | null;
    if (typeof body?.current !== "string" || !(await confirmed(user.id, body.current))) return fail(403, "Your current password is not correct.");
    await signOut();
    await query("delete from users where id = $1", [user.id]);
    return Response.json({ ok: true });
  });
