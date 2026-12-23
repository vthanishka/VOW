"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main role="alert">
      <h1>Something went wrong</h1>
      <p>This page hit a problem. Trying again may fix it.</p>
      <button type="button" className="primary" onClick={reset}>Try again</button>
    </main>
  );
}
