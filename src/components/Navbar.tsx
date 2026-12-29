"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import type { Role } from "@/lib/types";
import QuickSearch from "./QuickSearch";

const VISITOR = [["/mocks", "Mock tests"], ["/interview", "AI interview"], ["/signup?role=teacher", "For teachers"]];
const LINKS: Record<Role, string[][]> = {
  candidate: [["/dashboard", "Dashboard"], ["/mocks", "Mock tests"], ["/results", "Results"], ["/interview", "AI interview"]],
  teacher: [["/teach", "My mocks"], ["/mocks", "Mock library"]],
};

export default function Navbar({ user }: { user: { name: string; email: string; role: Role } | null }) {
  const path = usePathname(), router = useRouter();
  const [open, setOpen] = useState(false), [leaving, setLeaving] = useState(false);
  const close = () => setOpen(false), pages = user ? LINKS[user.role] : VISITOR;
  async function logout() {
    setLeaving(true);
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    setLeaving(false);
    close();
    // The refresh drops pages that were rendered for this account.
    router.push("/");
    router.refresh();
  }
  const link = "flex min-h-10 items-center rounded-lg px-3 font-semibold hover:bg-white/15 aria-[current=page]:bg-white/20 max-md:min-h-12";
  const links = pages.map(([href, label]) => <Link key={href} href={href} onClick={close} aria-current={path.startsWith(href) ? "page" : undefined} className={link}>{label}</Link>);
  const badge = user && <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-sun font-extrabold text-ink uppercase">{user.name[0]}</span>;
  const visitor = <><Link href="/login" onClick={close} className={link}>Log in</Link><Link href="/signup" onClick={close} className="key key-sun">Create account</Link></>;
  const item = "flex min-h-10 w-full items-center rounded-lg px-3 text-left font-semibold text-ink hover:bg-mist";
  return (
    <header className="sticky top-0 z-40 bg-violet text-white">
      <div className="wrap flex h-14 items-center gap-5">
        <Link href="/" className="flex items-center gap-2 text-xl font-extrabold" onClick={close}>
          <Image src="/images/mockzen_log_without_bg.png" alt="" width={30} height={28} className="rounded-lg bg-white p-0.5" />
          MockZen
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-0.5 md:flex">{links}</nav>
        <div className="ml-auto flex items-center gap-2">
          <QuickSearch pages={user ? [...pages, ["/account", "Account"]] : [...pages, ["/login", "Log in"]]} />
          {user ? (
            <div className="menu relative hidden md:block">
              <button type="button" aria-haspopup="true" className="flex min-h-10 items-center gap-2 rounded-full py-1 pr-3 pl-1 font-semibold hover:bg-white/15">
                {badge}<span className="max-w-32 truncate">{user.name.split(" ")[0]}</span>
                <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M2.5 4.5 6 8l3.5-3.5" /></svg>
              </button>
              {/* The padding bridges the gap, so the menu stays open on the way down to it. */}
              <div data-menu className="absolute top-full right-0 w-64 pt-2">
                <div className="rounded-2xl border border-line bg-white p-2 text-ink shadow-[0_18px_40px_-16px_#1d104680]">
                  <div className="border-b border-line px-3 pt-1.5 pb-3">
                    <p className="truncate font-bold">{user.name}</p>
                    <p className="truncate text-sm text-body">{user.email}</p>
                    <p className="mt-1.5 inline-block rounded-md bg-mist px-2 text-sm font-semibold capitalize">{user.role}</p>
                  </div>
                  <div className="pt-2">
                    <Link href={pages[0][0]} className={item}>{pages[0][1]}</Link>
                    <Link href="/account" className={item}>Account settings</Link>
                    <button type="button" onClick={logout} disabled={leaving} className={`${item} text-no hover:bg-no-soft`}>{leaving ? "Logging out" : "Log out"}</button>
                  </div>
                </div>
              </div>
            </div>
          ) : <div className="hidden items-center gap-1 md:flex">{visitor}</div>}
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? "Close menu" : "Open menu"} className="grid size-11 place-items-center rounded-lg md:hidden">
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d={open ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"} /></svg>
          </button>
        </div>
      </div>
      {open && (
        <nav id="mobile-menu" aria-label="Main" className="wrap flex flex-col gap-1 border-t border-white/25 py-3 md:hidden">
          {links}
          {user ? (
            <div className="mt-2 flex items-center gap-3 border-t border-white/25 pt-3">
              {badge}<Link href="/account" onClick={close} className="min-w-0 flex-1 truncate py-2 font-semibold">{user.name}</Link>
              <button type="button" onClick={logout} disabled={leaving} className="key key-ghost">{leaving ? "Logging out" : "Log out"}</button>
            </div>
          ) : visitor}
        </nav>
      )}
    </header>
  );
}
