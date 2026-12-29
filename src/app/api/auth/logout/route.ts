import { signOut } from "@/lib/auth";
import { guarded } from "@/lib/http";

export const POST = () =>
  guarded(async () => {
    await signOut();
    return Response.json({ ok: true });
  });
