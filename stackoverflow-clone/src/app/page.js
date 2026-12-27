import { Suspense } from "react";
import HomePage from "@/components/HomePage";

export default function Home() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-7xl px-6 py-12 text-sm text-slate-500">Loading community questions...</main>}>
      <HomePage />
    </Suspense>
  );
}
