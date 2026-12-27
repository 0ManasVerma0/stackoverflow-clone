"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowBigDown, ArrowBigUp } from "lucide-react";
import { useAuthStore } from "@/store/auth";

export default function VoteControl({ type, typeId, score = 0, vote = null, compact = false, onUpdate }) {
  const user = useAuthStore((state) => state.user);
  const jwt = useAuthStore((state) => state.jwt);
  const [currentScore, setCurrentScore] = useState(score);
  const [currentVote, setCurrentVote] = useState(vote);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const target = type === "question" ? "question" : "answer";

  async function castVote(voteStatus) {
    if (!user || !jwt) {
      setError(user ? "Your session expired. Log in again to vote." : "Log in to vote.");
      return;
    }

    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/vote", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwt}`,
        },
        body: JSON.stringify({ voteById: user.$id, voteStatus, type, typeId }),
      });
      const result = response.headers.get("content-type")?.includes("application/json")
        ? await response.json()
        : {};
      if (!response.ok) {
        throw new Error(result.error || result.message || `Vote request failed with status ${response.status}.`);
      }
      if (typeof result.data?.voteResult !== "number") {
        throw new Error(result.error || result.message || "The vote API did not return a vote total.");
      }

      const nextVote = currentVote === voteStatus ? null : voteStatus;
      setCurrentScore(result.data.voteResult);
      setCurrentVote(nextVote);
      onUpdate?.({ score: result.data.voteResult, vote: nextVote });
    } catch (voteError) {
      setError(voteError instanceof Error ? voteError.message : "Could not save your vote.");
    } finally {
      setPending(false);
    }
  }

  const frame = compact
    ? "inline-flex items-center gap-0.5 rounded-xl border border-slate-200 bg-slate-50 p-1"
    : "flex w-fit flex-col items-center rounded-2xl border border-slate-200 bg-white p-1.5";
  const button = "inline-flex size-9 items-center justify-center rounded-lg transition disabled:cursor-wait disabled:opacity-50";
  const inactive = "text-slate-500 hover:bg-slate-100 hover:text-slate-700";

  return (
    <div>
      <div className={frame} aria-label={`Vote on this ${target}`}>
        <button
          type="button"
          onClick={() => castVote("upvoted")}
          disabled={pending}
          aria-label={`Upvote ${target}`}
          aria-pressed={currentVote === "upvoted"}
          className={`${button} ${currentVote === "upvoted" ? "bg-orange-100 text-orange-700" : inactive}`}
        >
          <ArrowBigUp size={21} />
        </button>
        <span className={`${compact ? "min-w-6" : "py-1"} text-center text-sm font-semibold text-slate-700`} aria-live="polite">
          {currentScore}
        </span>
        <button
          type="button"
          onClick={() => castVote("downvoted")}
          disabled={pending}
          aria-label={`Downvote ${target}`}
          aria-pressed={currentVote === "downvoted"}
          className={`${button} ${currentVote === "downvoted" ? "bg-rose-50 text-rose-700" : inactive}`}
        >
          <ArrowBigDown size={21} />
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-1 max-w-40 text-xs leading-4 text-rose-700">
          {error === "Log in to vote." ? <><Link href="/login" className="font-semibold underline">Log in</Link> to vote.</> : error}
        </p>
      )}
    </div>
  );
}
