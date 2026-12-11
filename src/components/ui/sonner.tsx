"use client";

import { Toaster } from "sonner";

export function AppToaster() {
  return (
    <Toaster
      position="top-right"
      richColors
      closeButton
      duration={4000}
      toastOptions={{
        classNames: {
          toast:
            "rounded-2xl border border-primary/15 bg-card text-card-foreground shadow-lg shadow-primary/10 font-sans",
          title: "text-sm font-semibold",
          description: "text-xs text-muted-foreground",
          actionButton:
            "rounded-lg bg-primary text-primary-foreground text-xs font-semibold",
          cancelButton:
            "rounded-lg bg-muted text-muted-foreground text-xs font-medium",
          closeButton:
            "border-primary/15 bg-card text-muted-foreground hover:bg-muted hover:text-foreground",
        },
      }}
    />
  );
}
