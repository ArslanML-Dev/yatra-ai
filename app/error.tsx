"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/ui/ErrorState";
import { Button } from "@/components/ui/Button";
import { count } from "@/lib/usage/browser";
import { sectionOf } from "@/lib/usage/events";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // A tab left open while a new version went live asks for files that are gone.
    // One reload fetches the new version; the note in sessionStorage stops a loop.
    if (error.name === "ChunkLoadError" || /failed to load chunk/i.test(error.message)) {
      try {
        const last = Number(sessionStorage.getItem("yatra-reloaded"));
        if (Date.now() - last > 60_000) {
          sessionStorage.setItem("yatra-reloaded", String(Date.now()));
          window.location.reload();
          return;
        }
      } catch {
        // Storage blocked: show the message below instead.
      }
    }
    console.error(error);
    const section = sectionOf(window.location.pathname);
    if (section) count("error", `page ${section}`);
  }, [error]);

  return (
    <div className="mx-auto max-w-2xl px-6 py-24">
      <ErrorState
        title="Something went wrong"
        description="This page hit an unexpected error. You can try again, or head back to the homepage."
      />
      <div className="mt-6 flex justify-center gap-4">
        <Button onClick={reset} variant="primary">
          Try again
        </Button>
        <Button href="/" variant="ghost">
          Back to home
        </Button>
      </div>
    </div>
  );
}
