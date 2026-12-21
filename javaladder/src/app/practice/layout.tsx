import Link from "next/link";
import { Logo } from "@/components/ui";
import { requireUser } from "@/lib/session";
import { logout } from "../(auth)/actions";

export default async function PracticeLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between border-b border-slate-800 bg-slate-950/80 px-4 py-2.5">
        <div className="flex items-center gap-6">
          <Logo href="/practice" />
          <Link href="/practice" className="btn-ghost">Ladder</Link>
        </div>
        <div className="flex items-center gap-3 text-sm text-slate-400">
          <span className="hidden sm:inline">{user.name}</span>
          <form action={logout}>
            <button className="btn-ghost">Log out</button>
          </form>
        </div>
      </header>
      {children}
    </div>
  );
}
