import Link from "next/link";
import { ArrowUpRight, MessageCircle, Tag } from "lucide-react";
import VoteControl from "@/components/VoteControl";

function formatDate(value) {
  if (!value) return "recently";
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(value));
}

export function QuestionList({ questions, loading, error, onRetry, onVoteUpdate, viewerId }) {
  if (loading) {
    return (
      <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="animate-pulse px-5 py-6 sm:px-7">
            <div className="h-4 w-1/3 rounded bg-slate-100" />
            <div className="mt-3 h-5 w-4/5 rounded bg-slate-100" />
            <div className="mt-3 h-4 w-2/3 rounded bg-slate-100" />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-white px-6 py-12 text-center">
        <p className="font-semibold text-slate-900">We couldn’t load questions</p>
        <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-500">{error}</p>
        <button type="button" onClick={onRetry} className="mt-5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700">
          Try again
        </button>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">
          <MessageCircle size={23} />
        </span>
        <h3 className="mt-4 text-base font-semibold text-slate-900">No questions found</h3>
        <p className="mt-1.5 text-sm text-slate-500">Try a different search, or be the first to ask.</p>
        <Link href="/questions/ask" className="mt-5 inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600">
          Ask a question <ArrowUpRight size={16} />
        </Link>
      </div>
    );
  }

  return (
    <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
      {questions.map((question) => {
        const tags = Array.isArray(question.tags) ? question.tags : [];
        const author = question.authorId ? `Member ${question.authorId.slice(0, 6)}` : "Community member";
        return (
          <article key={question.$id} className="px-5 py-5 transition hover:bg-slate-50/70 sm:px-7 sm:py-6">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
              <span className="font-medium text-slate-500">{author}</span>
              <span aria-hidden="true">·</span>
              <time dateTime={question.$createdAt}>{formatDate(question.$createdAt)}</time>
            </div>
            <Link href={`/questions/${question.$id}`} className="group mt-2 block">
              <h2 className="text-[17px] font-semibold leading-6 tracking-[-0.01em] text-slate-900 transition group-hover:text-orange-600 sm:text-lg">
                {question.title}
              </h2>
            </Link>
            <p className="mt-2 line-clamp-2 max-w-3xl text-sm leading-6 text-slate-500">
              {question.content?.replace(/[#*_`>\[\]()]/g, "").replace(/\s+/g, " ").trim() || "Open this question to see the details."}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <VoteControl
                  key={`${question.$id}-${viewerId}`}
                  type="question"
                  typeId={question.$id}
                  score={question.voteScore}
                  vote={question.userVote}
                  compact
                  onUpdate={(result) => onVoteUpdate(question.$id, result)}
                />
                <div className="flex flex-wrap gap-1.5">
                  {tags.map((tag) => (
                    <span key={tag} className="rounded-md border border-orange-100 bg-orange-50/70 px-2 py-1 text-xs font-medium text-orange-700">{tag}</span>
                  ))}
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <MessageCircle size={15} className="text-slate-400" />
                {question.answerCount} {question.answerCount === 1 ? "answer" : "answers"}
              </span>
            </div>
          </article>
        );
      })}
    </div>
  );
}

export function TagList({ tags, onSelect }) {
  if (tags.length === 0) {
    return <p className="text-sm text-slate-500">Tags from community questions will appear here.</p>;
  }
  return (
    <div className="flex flex-wrap gap-2">
      {tags.map(({ name, count }) => (
        <button
          type="button"
          key={name}
          onClick={() => onSelect(name)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700"
        >
          <Tag size={12} /> {name} <span className="text-slate-400">{count}</span>
        </button>
      ))}
    </div>
  );
}
