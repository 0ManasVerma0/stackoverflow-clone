"use client";

import { useCallback, useEffect, useState } from "react";
import { Suspense } from "react";
import { useParams } from "next/navigation";
import { useTheme } from "next-themes";
import Link from "next/link";
import { ArrowLeft, MessageCircle, Send } from "lucide-react";
import { ID, Permission, Query, Role } from "appwrite";
import RTE, { MarkdownPreview } from "@/components/RTE";
import SiteHeader from "@/components/SiteHeader";
import { useAuthStore } from "@/store/auth";
import { databases } from "@/models/client/config";
import VoteControl from "@/components/VoteControl";
import { getVoteSummaries } from "@/lib/votes";
import env from "@/app/env";
import { answerCollection, db, questionCollection } from "@/models/name";

function formatDate(value) {
  if (!value) return "recently";
  return new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(value));
}

export default function QuestionDetailPage() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-5xl px-6 py-12 text-sm text-slate-500">Loading question...</main>}>
      <QuestionDetailContent />
    </Suspense>
  );
}

function QuestionDetailContent() {
  const { id } = useParams();
  const { resolvedTheme } = useTheme();
  const { user } = useAuthStore();
  const voterId = user?.$id || "";
  const [question, setQuestion] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [answerText, setAnswerText] = useState("");
  const appwriteConfigured = Boolean(
    env.appwrite.endpoint &&
    env.appwrite.endpoint !== "undefined" &&
    env.appwrite.projectId &&
    env.appwrite.projectId !== "undefined"
  );
  const [loading, setLoading] = useState(appwriteConfigured);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(appwriteConfigured ? "" : "Appwrite is not configured. Set NEXT_PUBLIC_APPWRITE_HOST_URL and NEXT_PUBLIC_APPWRITE_PROJECT_ID before loading questions.");
  const [answerError, setAnswerError] = useState("");

  const fetchQuestion = useCallback(async () => {
    const [questionDocument, answerResponse] = await Promise.all([
        databases.getDocument(db, questionCollection, id),
        databases.listDocuments(db, answerCollection, [Query.equal("questionId", id), Query.orderAsc("$createdAt"), Query.limit(100)]),
      ]);
    const answerDocuments = answerResponse.documents;
    const [questionVotes, answerVotes] = await Promise.all([
      getVoteSummaries("question", [id], voterId),
      getVoteSummaries("answer", answerDocuments.map((answer) => answer.$id), voterId),
    ]);

    return {
      question: {
        ...questionDocument,
        voteScore: questionVotes[id]?.score || 0,
        userVote: questionVotes[id]?.vote || null,
      },
      answers: answerDocuments.map((answer) => ({
        ...answer,
        voteScore: answerVotes[answer.$id]?.score || 0,
        userVote: answerVotes[answer.$id]?.vote || null,
      })),
    };
  }, [id, voterId]);

  useEffect(() => {
    if (!appwriteConfigured) return;
    let cancelled = false;

    async function load() {
      try {
        const result = await fetchQuestion();
        if (!cancelled) {
          setQuestion(result.question);
          setAnswers(result.answers);
          setError("");
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : "An unexpected error occurred while loading this question.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [appwriteConfigured, fetchQuestion]);

  async function handleRetry() {
    setLoading(true);
    setError("");
    try {
      const result = await fetchQuestion();
      setQuestion(result.question);
      setAnswers(result.answers);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "An unexpected error occurred while loading this question.");
    } finally {
      setLoading(false);
    }
  }

  async function handleAnswer(event) {
    event.preventDefault();
    if (!user) {
      setAnswerError("Please log in to post an answer.");
      return;
    }
    if (!answerText.trim()) {
      setAnswerError("Write an answer before posting.");
      return;
    }

    setIsSubmitting(true);
    setAnswerError("");
    try {
      const answer = await databases.createDocument(db, answerCollection, ID.unique(), {
        content: answerText.trim(),
        authorId: user.$id,
        questionId: id,
      }, [
        Permission.read(Role.any()),
        Permission.update(Role.user(user.$id)),
        Permission.delete(Role.user(user.$id)),
      ]);
      setAnswers((current) => [...current, { ...answer, voteScore: 0, userVote: null }]);
      setAnswerText("");
    } catch (submitError) {
      setAnswerError(submitError instanceof Error ? submitError.message : "Your answer could not be posted.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-10">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-slate-900">
          <ArrowLeft size={16} /> All questions
        </Link>

        {loading ? (
          <div className="mt-7 animate-pulse rounded-2xl border border-slate-200 bg-white p-8">
            <div className="h-5 w-2/3 rounded bg-slate-100" />
            <div className="mt-5 h-32 rounded bg-slate-100" />
          </div>
        ) : error ? (
          <div className="mt-7 rounded-2xl border border-rose-200 bg-white px-6 py-12 text-center">
            <h1 className="font-semibold text-slate-900">We couldn’t load this question</h1>
            <p className="mt-2 text-sm text-slate-500">{error}</p>
            <button type="button" onClick={handleRetry} className="mt-5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700">Try again</button>
          </div>
        ) : question && (
          <div className="mt-6 grid gap-7 lg:grid-cols-[minmax(0,1fr)_250px]">
            <div className="min-w-0">
              <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/30 sm:p-8">
                <div className="flex items-start gap-4">
                  <VoteControl
                    key={`${question.$id}-${voterId}`}
                    type="question"
                    typeId={question.$id}
                    score={question.voteScore}
                    vote={question.userVote}
                    onUpdate={(result) => setQuestion((current) => ({ ...current, voteScore: result.score, userVote: result.vote }))}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span className="font-medium text-slate-500">{question.authorId ? `Member ${question.authorId.slice(0, 6)}` : "Community member"}</span>
                      <span aria-hidden="true">·</span>
                      <time dateTime={question.$createdAt}>{formatDate(question.$createdAt)}</time>
                    </div>
                    <h1 className="mt-3 text-2xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-[32px]">{question.title}</h1>
                    <div className="markdown-body mt-6 text-[15px]" data-color-mode={resolvedTheme || "light"}>
                      <MarkdownPreview source={question.content || ""} />
                    </div>
                    <div className="mt-6 flex flex-wrap gap-2">
                      {(Array.isArray(question.tags) ? question.tags : []).map((tag) => (
                        <Link key={tag} href={`/?search=${encodeURIComponent(tag)}`} className="rounded-md border border-orange-100 bg-orange-50/70 px-2.5 py-1.5 text-xs font-medium text-orange-700 hover:bg-orange-100">{tag}</Link>
                      ))}
                    </div>
                  </div>
                </div>
              </article>

              <section className="mt-8">
                <div className="flex items-center gap-2">
                  <MessageCircle size={19} className="text-orange-600" />
                  <h2 className="text-xl font-semibold tracking-tight text-slate-900">{answers.length} {answers.length === 1 ? "Answer" : "Answers"}</h2>
                </div>
                {answers.length > 0 ? (
                  <div className="mt-4 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                    {answers.map((answer) => (
                      <article key={answer.$id} className="p-5 sm:p-7">
                        <div className="flex items-start gap-4">
                          <VoteControl
                            key={`${answer.$id}-${voterId}`}
                            type="answer"
                            typeId={answer.$id}
                            score={answer.voteScore}
                            vote={answer.userVote}
                            onUpdate={(result) => setAnswers((current) => current.map((item) => item.$id === answer.$id
                              ? { ...item, voteScore: result.score, userVote: result.vote }
                              : item
                            ))}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="markdown-body text-[15px]" data-color-mode={resolvedTheme || "light"}><MarkdownPreview source={answer.content || ""} /></div>
                            <div className="mt-5 text-xs text-slate-400">
                              Answered by <span className="font-medium text-slate-500">{answer.authorId ? `Member ${answer.authorId.slice(0, 6)}` : "Community member"}</span>
                              {answer.$createdAt ? ` · ${formatDate(answer.$createdAt)}` : ""}
                            </div>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 rounded-xl border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-500">There are no answers yet. Share what you know to help out.</p>
                )}
              </section>

              <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/30 sm:p-7">
                <h2 className="text-lg font-semibold text-slate-900">Your answer</h2>
                <form onSubmit={handleAnswer} className="mt-4">
                  <div className="overflow-hidden rounded-lg border border-slate-200 focus-within:border-orange-300 focus-within:ring-4 focus-within:ring-orange-100" data-color-mode={resolvedTheme || "light"}>
                    <RTE
                      value={answerText}
                      onChange={(value) => setAnswerText(value || "")}
                      preview="edit"
                      height={220}
                      textareaProps={{ placeholder: "Write an answer that helps solve the problem..." }}
                    />
                  </div>
                  {answerError && <p role="alert" className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700">{answerError}</p>}
                  {!user && <p className="mt-3 text-sm text-slate-500">Please <Link href="/login" className="font-semibold text-orange-600 hover:underline">log in</Link> to post an answer.</p>}
                  <button type="submit" disabled={isSubmitting} className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-orange-500 px-4 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60">
                    <Send size={15} /> {isSubmitting ? "Posting..." : "Post your answer"}
                  </button>
                </form>
              </section>
            </div>

            <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/30">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">Question details</p>
              <div className="mt-4 space-y-4 text-sm">
                <div><p className="text-slate-400">Asked</p><p className="mt-0.5 font-medium text-slate-700">{formatDate(question.$createdAt)}</p></div>
                <div><p className="text-slate-400">Answers</p><p className="mt-0.5 font-medium text-slate-700">{answers.length}</p></div>
                <div><p className="text-slate-400">Asked by</p><p className="mt-0.5 font-medium text-slate-700">{question.authorId ? `Member ${question.authorId.slice(0, 6)}` : "Community member"}</p></div>
              </div>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
