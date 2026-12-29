import { z } from "zod";
import { allow, checkPassword, clientIp, home, signIn } from "@/lib/auth";
import { query } from "@/lib/db";
import { fail, guarded, readBody } from "@/lib/http";
import type { Role } from "@/lib/types";

const Body = z.object({ email: z.string().trim().toLowerCase().max(200), password: z.string().max(200) });

export const POST = (req: Request) =>
  guarded(async () => {
    const p = Body.safeParse(await readBody(req));
    if (!p.success) return fail(400, "Enter your email and password.");
    const { email, password } = p.data, ip = await clientIp();
    const ok = (await allow(`login:${email}:${ip}`, 10, 900)) && (await allow(`login:${email}`, 50, 900)) && (await allow(`login:${ip}`, 300, 900));
    if (!ok) return fail(429, "Too many attempts. Wait 15 minutes and try again.");
    const [u] = await query<{ id: string; role: Role; password_hash: string }>("select id, role, password_hash from users where email = $1", [email]);
    if (!(await checkPassword(password, u?.password_hash))) return fail(401, "That email and password do not match.");
    await query("delete from throttle where key = $1", [`login:${email}:${ip}`]);
    await signIn(u.id);
    return Response.json({ home: home(u) });
  });
