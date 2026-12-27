"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Search, Layers3 } from "lucide-react";
import { useAuthStore } from "@/store/auth";
import ThemeToggle from "@/components/ThemeToggle";

export default function SiteHeader({ searchValue, onSearchChange }) {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const controlsSearch = typeof onSearchChange === "function";

  function handleSearch(event) {
    if (controlsSearch) {
      event.preventDefault();
      return;
    }
    if (event.currentTarget.search.value.trim()) {
      event.currentTarget.search.value = event.currentTarget.search.value.trim();
    }
  }

  async function handleLogout() {
    await logout();
    router.push("/");
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-[68px] max-w-[1440px] items-center gap-5 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="Stack Overflow Clone home">
          <span className="flex size-9 items-center justify-center rounded-xl bg-orange-500 text-white shadow-sm shadow-orange-200">
            <Layers3 size={20} strokeWidth={2.3} />
          </span>
          <span className="hidden text-[17px] font-bold tracking-tight text-slate-900 sm:inline">
            stack<span className="font-medium text-slate-500">overflow</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium text-slate-500 md:flex">
          <Link href="/" className="transition hover:text-slate-900">Questions</Link>
          <a href="#about" className="transition hover:text-slate-900">Community</a>
        </nav>

        <form
          action="/"
          method="get"
          onSubmit={handleSearch}
          className="relative ml-auto w-full max-w-[540px]"
          role="search"
        >
          <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            aria-label="Search questions"
            name="search"
            type="search"
            placeholder="Search questions..."
            value={controlsSearch ? searchValue : undefined}
            onChange={controlsSearch ? (event) => onSearchChange(event.target.value) : undefined}
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-orange-300 focus:bg-white focus:ring-4 focus:ring-orange-100"
          />
        </form>

        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />
          {user ? (
            <>
              <div className="hidden items-center gap-2.5 text-sm sm:flex">
                <span className="flex size-8 items-center justify-center rounded-full bg-orange-100 text-xs font-bold text-orange-700">
                  {user.name?.slice(0, 1)?.toUpperCase() || "U"}
                </span>
                <span className="max-w-28 truncate font-medium text-slate-700">{user.name || "Your account"}</span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex size-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut size={17} />
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900">
                Log in
              </Link>
              <Link href="/register" className="rounded-lg bg-orange-500 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600">
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
