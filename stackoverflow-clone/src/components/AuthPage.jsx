"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Layers3, LockKeyhole } from "lucide-react";
import { useAuthStore } from "@/store/auth";
import ThemeToggle from "@/components/ThemeToggle";

export default function AuthPage({ mode }) {
  const isRegister = mode === "register";
  const router = useRouter();
  const { login, createAccount } = useAuthStore();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const firstName = data.get("firstname")?.toString().trim() || "";
    const lastName = data.get("lastname")?.toString().trim() || "";
    const email = data.get("email")?.toString().trim() || "";
    const password = data.get("password")?.toString() || "";

    if ((isRegister && (!firstName || !lastName)) || !email || !password) {
      setError("Please fill out all fields.");
      return;
    }

    setIsSubmitting(true);
    setError("");
    try {
      if (isRegister) {
        const createResponse = await createAccount(`${firstName} ${lastName}`, email, password);
        if (!createResponse.success) {
          throw createResponse.error || new Error("Your account could not be created. Please try again.");
        }
      }
      const loginResponse = await login(email, password);
      if (!loginResponse.success) {
        throw loginResponse.error || new Error("Your login details could not be verified. Please try again.");
      }
      router.push("/");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "We couldn’t authenticate your account. Please try again.");
      setIsSubmitting(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f7f8fa] px-4 py-12">
      <div className="pointer-events-none absolute -left-28 -top-32 size-96 rounded-full bg-orange-100/70 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-44 -right-28 size-[28rem] rounded-full bg-blue-100/50 blur-3xl" />
      <div className="relative w-full max-w-[420px]">
        <div className="mb-7 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-slate-900">
            <ArrowLeft size={16} /> Back to questions
          </Link>
          <ThemeToggle />
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-7 shadow-xl shadow-slate-200/50 sm:p-9">
          <Link href="/" className="flex w-fit items-center gap-2.5">
            <span className="flex size-10 items-center justify-center rounded-xl bg-orange-500 text-white"><Layers3 size={21} /></span>
            <span className="text-lg font-bold tracking-tight text-slate-900">stack<span className="font-medium text-slate-500">overflow</span></span>
          </Link>
          <h1 className="mt-7 text-2xl font-semibold tracking-tight text-slate-900">
            {isRegister ? "Join the community" : "Welcome back"}
          </h1>
          <p className="mt-1.5 text-sm leading-6 text-slate-500">
            {isRegister ? "Create an account to ask, answer, and learn together." : "Log in to continue sharing what you know."}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {isRegister && (
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-sm font-medium text-slate-700">First name</span>
                  <input name="firstname" autoComplete="given-name" required className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-orange-300 focus:ring-4 focus:ring-orange-100" />
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-slate-700">Last name</span>
                  <input name="lastname" autoComplete="family-name" required className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-orange-300 focus:ring-4 focus:ring-orange-100" />
                </label>
              </div>
            )}
            <label className="block">
              <span className="text-sm font-medium text-slate-700">Email</span>
              <input name="email" type="email" autoComplete="email" required className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-orange-300 focus:ring-4 focus:ring-orange-100" />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-slate-700">Password</span>
              <input name="password" type="password" autoComplete={isRegister ? "new-password" : "current-password"} minLength={8} required className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-orange-300 focus:ring-4 focus:ring-orange-100" />
            </label>
            {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700">{error}</p>}
            <button type="submit" disabled={isSubmitting} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-orange-500 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60">
              <LockKeyhole size={16} /> {isSubmitting ? "Please wait..." : isRegister ? "Create account" : "Log in"}
            </button>
          </form>
          <p className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-500">
            {isRegister ? "Already have an account?" : "New to the community?"}{" "}
            <Link href={isRegister ? "/login" : "/register"} className="font-semibold text-orange-600 hover:text-orange-700">
              {isRegister ? "Log in" : "Create an account"}
            </Link>
          </p>
        </div>
        <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-slate-400"><LockKeyhole size={13} /> Your account is secured with Appwrite.</p>
      </div>
    </main>
  );
}
