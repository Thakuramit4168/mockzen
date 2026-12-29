import "server-only";
import { getUser } from "./auth";
import { NoDatabase } from "./db";
import type { User } from "./types";

export const fail = (status: number, error: string, code?: string) => Response.json({ error, code }, { status });

/** Wraps a route: turns database trouble into a readable message instead of a bare 500. */
export async function guarded(run: () => Promise<Response>): Promise<Response> {
  try {
    return await run();
  } catch (e) {
    if (e instanceof NoDatabase) return fail(503, "Accounts are not switched on yet. The site owner needs to connect a database.", "no_database");
    console.error(e);
    return fail(500, "Something went wrong on the server. Try again.");
  }
}
export const signedIn = (run: (user: User) => Promise<Response>) =>
  guarded(async () => {
    const user = await getUser();
    return user ? run(user) : fail(401, "Your login has ended. Log in again in another tab, then retry here.", "signed_out");
  });
export const readBody = (req: Request): Promise<unknown> => req.json().catch(() => null);
