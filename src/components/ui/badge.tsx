import * as React from "react";

import { cn } from "@/lib/utils";

function Badge({
  className,
  variant = "default",
  ...props
}: React.ComponentProps<"span"> & { variant?: "default" | "secondary" }) {
  return (
    <span
      className={cn(
        "border-primary/15 bg-secondary text-secondary-foreground inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold",
        variant === "secondary" &&
          "bg-muted text-muted-foreground border-border",
        className,
      )}
      {...props}
    />
  );
}

export { Badge };
