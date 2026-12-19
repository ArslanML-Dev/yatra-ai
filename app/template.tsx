import { ViewTransition } from "react";

// Re-mounts on every navigation. In browsers with View Transitions the old
// page lifts away and the new one rises in (see .page-enter/.page-exit in
// globals.css); elsewhere the page simply fades up.
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page-enter" exit="page-exit" default="none">
      <div className="page-in">{children}</div>
    </ViewTransition>
  );
}
