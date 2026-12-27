"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, CircleHelp, Sparkles, UsersRound } from "lucide-react";
import { Query } from "appwrite";
import { databases } from "@/models/client/config";
import { useAuthStore } from "@/store/auth";
import { getVoteSummaries } from "@/lib/votes";
import env from "@/app/env";
import { answerCollection, db, questionCollection } from "@/models/name";
import SiteHeader from "@/components/SiteHeader";
import { QuestionList, TagList } from "@/components/QuestionList";

const APPWRITE_CONFIGURED = Boolean(
  env.appwrite.endpoint &&
  env.appwrite.endpoint !== "undefined" &&
  env.appwrite.projectId &&
  env.appwrite.projectId !== "undefined"
);

export default function HomePage() {
  const searchParams = useSearchParams();
  const initialSearch = searchParams.get("search") || "";
  const voterId = useAuthStore((state) => state.user?.$id || "");
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(APPWRITE_CONFIGURED);
  const [error, setError] = useState(APPWRITE_CONFIGURED ? "" : "Connect Appwrite by setting NEXT_PUBLIC_APPWRITE_HOST_URL and NEXT_PUBLIC_APPWRITE_PROJECT_ID in your environment, then restart the app.");
  const [search, setSearch] = useState(initialSearch);
  const [sort, setSort] = useState("newest");

  const fetchQuestions = useCallback(async () => {
    const [questionResponse, answerResponse] = await Promise.all([
        databases.listDocuments(db, questionCollection, [Query.orderDesc("$createdAt"), Query.limit(100)]),
        databases.listDocuments(db, answerCollection, [Query.limit(500)]),
      ]);
    const voteSummaries = await getVoteSummaries(
      "question",
      questionResponse.documents.map((question) => question.$id),
      voterId
    );
    const answerCounts = answerResponse.documents.reduce((counts, answer) => {
      counts[answer.questionId] = (counts[answer.questionId] || 0) + 1;
      return counts;
    }, {});
    return questionResponse.documents.map((question) => ({
      ...question,
      answerCount: answerCounts[question.$id] || 0,
      voteScore: voteSummaries[question.$id]?.score || 0,
      userVote: voteSummaries[question.$id]?.vote || null,
    }));
  }, [voterId]);

  useEffect(() => {
    if (!APPWRITE_CONFIGURED) return;
    let cancelled = false;

    async function load() {
      try {
        const results = await fetchQuestions();
        if (!cancelled) {
          setQuestions(results);
          setError("");
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : "An unexpected error occurred while loading questions.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [fetchQuestions]);

  async function handleRetry() {
    setLoading(true);
    setError("");
    try {
      setQuestions(await fetchQuestions());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "An unexpected error occurred while loading questions.");
    } finally {
      setLoading(false);
    }
  }

  function handleVoteUpdate(questionId, result) {
    setQuestions((current) => current.map((question) => question.$id === questionId
      ? { ...question, voteScore: result.score, userVote: result.vote }
      : question
    ));
  }

  const filteredQuestions = useMemo(() => {
    const term = search.trim().toLowerCase();
    const filtered = questions.filter((question) => {
      if (!term) return true;
      const tags = Array.isArray(question.tags) ? question.tags : [];
      return [question.title, question.content, ...tags].some((value) => value?.toLowerCase().includes(term));
    });
    if (sort === "unanswered") return filtered.filter((question) => question.answerCount === 0);
    if (sort === "answered") return filtered.filter((question) => question.answerCount > 0).sort((a, b) => b.answerCount - a.answerCount);
    return filtered;
  }, [questions, search, sort]);

  const popularTags = useMemo(() => {
    const counts = {};
    questions.forEach((question) => {
      (Array.isArray(question.tags) ? question.tags : []).forEach((tag) => {
        counts[tag] = (counts[tag] || 0) + 1;
      });
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, count]) => ({ name, count }));
  }, [questions]);

  return (
    <div className="min-h-screen">
      <SiteHeader searchValue={search} onSearchChange={setSearch} />
      <main className="mx-auto max-w-[1440px] px-4 pb-16 pt-8 sm:px-6 lg:px-8 lg:pt-10">
        <section className="relative overflow-hidden rounded-3xl bg-[#182235] px-6 py-8 text-white shadow-sm sm:px-9 sm:py-10">
          <div className="pointer-events-none absolute -right-16 -top-28 size-80 rounded-full border-[48px] border-white/[0.04]" />
          <div className="pointer-events-none absolute right-44 top-14 size-24 rounded-full bg-orange-400/10 blur-2xl" />
          <div className="relative z-10 max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-slate-200">
              <Sparkles size={14} className="text-orange-300" /> A community for curious developers
            </span>
            <h1 className="mt-5 text-3xl font-semibold leading-tight tracking-[-0.03em] sm:text-[38px]">
              Great code starts with <span className="text-orange-300">a good question.</span>
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">
              Find answers, share what you know, and help build a better community for developers.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link href="/questions/ask" className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-400">
                Ask a question <ArrowRight size={16} />
              </Link>
              <a href="#questions" className="rounded-lg px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/10">
                Explore questions
              </a>
            </div>
          </div>
        </section>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_300px] xl:gap-10">
          <section id="questions" className="min-w-0 scroll-mt-24">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-orange-600">The community</p>
                <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-900">Explore questions</h2>
                <p className="mt-1 text-sm text-slate-500">{questions.length} questions shared by developers</p>
              </div>
              <Link href="/questions/ask" className="hidden items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 sm:inline-flex">
                Ask question <ArrowRight size={15} />
              </Link>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1" aria-label="Filter questions">
                {[
                  ["newest", "Newest"],
                  ["unanswered", "Unanswered"],
                  ["answered", "Most answered"],
                ].map(([value, label]) => (
                  <button
                    type="button"
                    key={value}
                    onClick={() => setSort(value)}
                    aria-pressed={sort === value}
                    className={`rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${sort === value ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <span className="text-xs text-slate-400">{filteredQuestions.length} results</span>
            </div>

            <div className="mt-4">
              <QuestionList
                questions={filteredQuestions}
                loading={loading}
                error={error}
                onRetry={handleRetry}
                onVoteUpdate={handleVoteUpdate}
                viewerId={voterId}
              />
            </div>
          </section>

          <aside className="space-y-5">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/30">
              <div className="flex items-center gap-2 text-slate-900">
                <span className="flex size-8 items-center justify-center rounded-lg bg-orange-50 text-orange-600"><CircleHelp size={17} /></span>
                <h2 className="font-semibold">How it works</h2>
              </div>
              <p className="mt-3 text-sm leading-6 text-slate-500">Ask a focused question, add useful tags, and share enough detail for the community to help.</p>
              <Link href="/questions/ask" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-orange-600 hover:text-orange-700">
                Ask your first question <ArrowRight size={15} />
              </Link>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/30">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-semibold text-slate-900">Popular tags</h2>
                <span className="text-xs text-slate-400">by questions</span>
              </div>
              <div className="mt-4">
                <TagList tags={popularTags} onSelect={(tag) => setSearch(tag)} />
              </div>
            </section>

            <section id="about" className="rounded-2xl border border-orange-100 bg-orange-50/70 p-5">
              <div className="flex size-9 items-center justify-center rounded-xl bg-white text-orange-600 shadow-sm"><UsersRound size={18} /></div>
              <h2 className="mt-3 font-semibold text-slate-900">Learn together</h2>
              <p className="mt-1.5 text-sm leading-6 text-slate-600">Every thoughtful question and helpful answer makes the community stronger.</p>
              <Link href="/register" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-orange-700 hover:text-orange-800">
                Join the community <ArrowRight size={15} />
              </Link>
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
}
