import { z } from "zod";
import { allow, clientIp, hashPassword, home, newId, signIn } from "@/lib/auth";
import { query } from "@/lib/db";
import { fail, guarded, readBody } from "@/lib/http";

const Body = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(60, "Use a shorter name."),
  email: z.string().trim().toLowerCase().max(200).pipe(z.email("Enter a valid email address.")),
  password: z.string().min(8, "Use at least 8 characters for the password.").max(200),
  role: z.enum(["candidate", "teacher"], "Choose candidate or teacher."),
});

export const POST = (req: Request) =>
  guarded(async () => {
    const p = Body.safeParse(await readBody(req));
    if (!p.success) return fail(400, p.error.issues[0].message);
    // Generous, because a whole class can sign up from one school network.
    if (!(await allow(`signup:${await clientIp()}`, 200, 3600))) return fail(429, "Too many new accounts from this network. Try again in an hour.");
    const { name, email, password, role } = p.data;
    const [u] = await query<{ id: string }>(
      "insert into users (id, email, name, role, password_hash) values ($1, $2, $3, $4, $5) on conflict (email) do nothing returning id",
      [newId(), email, name, role, await hashPassword(password)],
    );
    if (!u) return fail(409, "That email already has an account. Log in instead.");
    await signIn(u.id);
    return Response.json({ home: home({ role }) });
  });
