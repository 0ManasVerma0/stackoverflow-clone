"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useTheme } from "next-themes";
import { ArrowLeft, CheckCircle2, CircleHelp } from "lucide-react";
import { ID, Permission, Role } from "appwrite";
import RTE from "@/components/RTE";
import SiteHeader from "@/components/SiteHeader";
import { useAuthStore } from "@/store/auth";
import { databases } from "@/models/client/config";
import env from "@/app/env";
import { db, questionCollection } from "@/models/name";

export default function AskQuestionPage() {
  const router = useRouter();
  const { resolvedTheme } = useTheme();
  const { user } = useAuthStore();
  const [content, setContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const title = formData.get("title")?.toString().trim() || "";
    const tags = [...new Set((formData.get("tags")?.toString() || "").split(",").map((tag) => tag.trim()).filter(Boolean))];

    if (!user) {
      setError("Please log in before asking a question.");
      return;
    }
    if (!title || !content.trim() || tags.length === 0) {
      setError("Add a title, question details, and at least one tag.");
      return;
    }
    if (tags.length > 5) {
      setError("Choose no more than five tags.");
      return;
    }
    if (!env.appwrite.endpoint || env.appwrite.endpoint === "undefined" || !env.appwrite.projectId || env.appwrite.projectId === "undefined") {
      setError("Appwrite is not configured. Set NEXT_PUBLIC_APPWRITE_HOST_URL and NEXT_PUBLIC_APPWRITE_PROJECT_ID before posting.");
      return;
    }

    setIsSubmitting(true);
    setError("");
    try {
      const question = await databases.createDocument(db, questionCollection, ID.unique(), {
        title,
        content: content.trim(),
        authorId: user.$id,
        tags,
      }, [
        Permission.read(Role.any()),
        Permission.update(Role.user(user.$id)),
        Permission.delete(Role.user(user.$id)),
      ]);
      router.push(`/questions/${question.$id}`);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Your question could not be posted.");
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-12">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-slate-900">
          <ArrowLeft size={16} /> Back to questions
        </Link>

        <div className="mt-7 grid gap-8 lg:grid-cols-[minmax(0,1fr)_260px]">
          <section>
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-700"><CircleHelp size={20} /></span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-orange-600">Share your knowledge gap</p>
                <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">Ask a public question</h1>
                <p className="mt-2 text-sm leading-6 text-slate-500">Be specific and imagine you’re asking a question to another person.</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-7 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/30 sm:p-7">
              <label className="block">
                <span className="text-sm font-semibold text-slate-800">Title</span>
                <span className="mt-1 block text-xs text-slate-500">Be specific and imagine you’re asking a question to another person.</span>
                <input
                  name="title"
                  required
                  maxLength={100}
                  placeholder="e.g. How do I safely update nested state in React?"
                  className="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3.5 text-sm outline-none transition placeholder:text-slate-400 focus:border-orange-300 focus:ring-4 focus:ring-orange-100"
                />
              </label>

              <div>
                <label className="text-sm font-semibold text-slate-800" htmlFor="question-content">What are the details of your problem?</label>
                <p className="mt-1 text-xs text-slate-500">Include what you tried, what you expected, and any relevant code or errors.</p>
                <div className="mt-2 overflow-hidden rounded-lg border border-slate-200 focus-within:border-orange-300 focus-within:ring-4 focus-within:ring-orange-100" data-color-mode={resolvedTheme || "light"}>
                  <RTE
                    value={content}
                    onChange={(value) => setContent(value || "")}
                    preview="edit"
                    height={260}
                    textareaProps={{ placeholder: "Describe your question..." }}
                  />
                </div>
              </div>

              <label className="block">
                <span className="text-sm font-semibold text-slate-800">Tags</span>
                <span className="mt-1 block text-xs text-slate-500">Add up to 5 tags, separated by commas.</span>
                <input
                  name="tags"
                  required
                  placeholder="javascript, react, state"
                  className="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3.5 text-sm outline-none transition placeholder:text-slate-400 focus:border-orange-300 focus:ring-4 focus:ring-orange-100"
                />
              </label>

              {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700">{error}</p>}
              {!user && (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-amber-800">
                  You’ll need to <Link href="/login" className="font-semibold underline">log in</Link> to post your question.
                </p>
              )}
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-orange-500 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <CheckCircle2 size={16} /> {isSubmitting ? "Posting..." : "Post your question"}
              </button>
            </form>
          </section>

          <aside className="h-fit rounded-2xl border border-orange-100 bg-orange-50/70 p-5">
            <h2 className="font-semibold text-slate-900">Writing a good question</h2>
            <ul className="mt-3 space-y-3 text-sm leading-5 text-slate-600">
              <li>• Summarize the specific problem in the title.</li>
              <li>• Include enough detail to reproduce the issue.</li>
              <li>• Show what you tried and what happened.</li>
              <li>• Add a few relevant technology tags.</li>
            </ul>
          </aside>
        </div>
      </main>
    </div>
  );
}
