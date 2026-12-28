import type { Metadata } from "next";
import ResultsList from "@/components/ResultsList";

export const metadata: Metadata = { title: "My results" };

export default function Page() {
  return (
    <div className="wrap py-12 sm:py-16">
      <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">My results</h1>
      <p className="mt-3 max-w-2xl text-lg">Your last 15 attempts, stored in this browser.</p>
      <ResultsList />
    </div>
  );
}
