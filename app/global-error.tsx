"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useEffect } from "react";

/** The last net: shown only when the page frame itself breaks, so it brings its own styles and needs nothing else to load. */
export default function RootError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#fbf6ec", color: "#1c2433", fontFamily: "system-ui, sans-serif" }}>
        <title>Something went wrong | Yatra AI</title>
        <main style={{ maxWidth: 440, padding: 24 }}>
          <h1 style={{ fontSize: 28, margin: "0 0 8px" }}>Yatra stopped working</h1>
          <p style={{ fontSize: 17, lineHeight: 1.5, margin: "0 0 20px" }}>Your trip and saved places are still on this device. In an emergency, call 112.</p>
          <button type="button" onClick={reset} style={{ minHeight: 48, padding: "0 20px", border: 0, borderRadius: 8, background: "#1c2433", color: "#fff", fontSize: 17, fontWeight: 700, cursor: "pointer" }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
