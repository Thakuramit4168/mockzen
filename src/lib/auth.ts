import "server-only";
import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { query } from "./db";
import type { Role, User } from "./types";

const COOKIE = "mockzen_session", DAYS = 30;

// OWASP's scrypt setting for 32 MB of memory, which suits small serverless functions.
const COST = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((ok, fail) => scrypt(password.normalize("NFKC"), salt, 32, COST, (e, key) => (e ? fail(e) : ok(key))));

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString("base64url")}.${(await derive(password, salt)).toString("base64url")}`;
}
/** Does the same work when there is no such user, so timing does not reveal who has an account. */
export async function checkPassword(password: string, stored: string | undefined) {
  const [salt, key] = (stored ?? `${"A".repeat(22)}.${"A".repeat(43)}`).split(".").map((x) => Buffer.from(x, "base64url"));
  return timingSafeEqual(await derive(password, salt), key) && !!stored;
}

const digest = (token: string) => createHash("sha256").update(token).digest("hex");

export async function signIn(userId: string) {
  const token = randomBytes(32).toString("base64url"), expires = new Date(Date.now() + DAYS * 86_400_000);
  await query("delete from sessions where expires_at < now()");
  await query("insert into sessions (id, user_id, expires_at) values ($1, $2, $3)", [digest(token), userId, expires]);
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", expires });
}
export async function signOut() {
  const jar = await cookies(), token = jar.get(COOKIE)?.value;
  if (token) await query("delete from sessions where id = $1", [digest(token)]);
  jar.delete(COOKIE);
}
/** Signs every other device out, for example after a password change. */
export async function dropOtherSessions(userId: string) {
  const token = (await cookies()).get(COOKIE)?.value ?? "";
  await query("delete from sessions where user_id = $1 and id <> $2", [userId, digest(token)]);
}

export const getUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [u] = await query<User>("select u.id, u.name, u.email, u.role from sessions s join users u on u.id = s.user_id where s.id = $1 and s.expires_at > now()", [digest(token)]);
  return u ?? null;
});

/** For pages. Sends visitors to log in and brings them back to `path` afterwards. */
export async function requireUser(path: string, role?: Role): Promise<User> {
  const user = await getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(path)}`);
  if (role && user.role !== role) redirect(home(user));
  return user;
}
export const home = (u: Pick<User, "role">) => (u.role === "teacher" ? "/teach" : "/dashboard");

/** Counts a hit against `key`; false once it passes `limit` within the window. */
export async function allow(key: string, limit: number, seconds: number) {
  const [r] = await query<{ hits: number }>(
    `insert into throttle (key, hits, resets_at) values ($1, 1, now() + $2 * interval '1 second')
     on conflict (key) do update set
       hits = case when throttle.resets_at < now() then 1 else throttle.hits + 1 end,
       resets_at = case when throttle.resets_at < now() then excluded.resets_at else throttle.resets_at end
     returning hits`,
    [key, seconds],
  );
  return r.hits <= limit;
}
export async function clientIp() {
  const h = await headers();
  return h.get("x-nf-client-connection-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
}
export const newId = () => randomUUID();
