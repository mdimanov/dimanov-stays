"use client";

import Link from "next/link";
import BrandHeader from "@/components/BrandHeader";

export default function NotFoundPage() {
  return (
    <>
      <BrandHeader />
      <main className="min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center bg-background p-6">
        <div className="text-center max-w-md bg-surface border border-line p-10 rounded-2xl shadow-card">
          <h1 className="text-6xl font-extrabold text-brand mb-4">404</h1>
          <h2 className="text-3xl font-bold mb-4 text-foreground">
            Oops! Page not found
          </h2>
          <p className="text-muted mb-6">
            The page you are looking for does not exist. Maybe try one of the
            links below?
          </p>
          <Link
            href="/"
            className="inline-block bg-brand text-brand-contrast font-semibold px-6 py-3 rounded-xl shadow-brand hover:bg-brand-hover transition"
          >
            Back to Home
          </Link>
        </div>
      </main>
    </>
  );
}
