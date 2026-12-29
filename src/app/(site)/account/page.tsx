import type { Metadata } from "next";
import AccountForm from "@/components/AccountForm";
import Band from "@/components/Band";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Account" };

export default async function Page() {
  const user = await requireUser("/account");
  return (
    <>
      <Band title={user.name}><p>You are using a {user.role} account.</p></Band>
      <div className="wrap pb-8"><AccountForm user={user} /></div>
    </>
  );
}
