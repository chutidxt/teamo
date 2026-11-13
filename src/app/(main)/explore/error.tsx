"use client";

import { Button } from "@/components/ui/button";
import { FolderSearchIcon } from "@/components/ui/icons";
import { EmptyState } from "@/components/ui/state";

export default function ExploreError({ reset }: { error: Error; reset: () => void }) {
  return (
    <EmptyState
      icon={<FolderSearchIcon />}
      title="Couldn't load projects"
      description="Something went wrong on our side. Please try again in a moment."
      action={
        <Button variant="primary" onClick={reset}>
          Try again
        </Button>
      }
    />
  );
}
