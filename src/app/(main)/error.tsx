"use client";

import { Button, ButtonLink } from "@/components/ui/button";
import { AlertIcon } from "@/components/ui/icons";
import { EmptyState } from "@/components/ui/state";

export default function MainError({ reset }: { error: Error; reset: () => void }) {
  return (
    <EmptyState
      icon={<AlertIcon />}
      title="Something went wrong"
      description="We could not load this page. Please try again in a moment."
      action={
        <div className="flex flex-wrap justify-center gap-3">
          <ButtonLink href="/" variant="outline">Back to Home</ButtonLink>
          <Button variant="primary" onClick={reset}>Try again</Button>
        </div>
      }
    />
  );
}
