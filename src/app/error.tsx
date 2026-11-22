"use client";

import { Button, ButtonLink } from "@/components/ui/button";

export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-3xl font-bold">Something went wrong</h1>
      <p className="max-w-md text-sm text-gray-text">We could not load this page. Please try again in a moment.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <ButtonLink href="/" variant="outline">Back to Home</ButtonLink>
        <Button variant="primary" onClick={reset}>Try again</Button>
      </div>
    </main>
  );
}
