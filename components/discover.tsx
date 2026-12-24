"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { DiscoverStart, IdeaLinks } from "@/components/discover-start";
import { useImageTools } from "@/components/image-tools";
import { Empty } from "@/components/library-gate";
import { Masonry, MasonrySkeleton } from "@/components/masonry";
import { NextStep } from "@/components/next-step";
import { SearchBox } from "@/components/search-box";
import { relatedTo } from "@/lib/images/ideas";
import { CATEGORIES, COLORS, ORIENTATIONS, parseSearch, searchToQuery, type ImageResponse, type ImageSearch } from "@/lib/images/search";
import { count } from "@/lib/names";
import type { ImageAsset } from "@/lib/types";
import { useLibrary } from "@/lib/use-library";
import "./discover.css";

const hrefFor = (search: ImageSearch) => {
  const query = searchToQuery(search);
  return query ? `/discover?${query}` : "/discover";
};
const capital = (word: string) => word[0].toUpperCase() + word.slice(1);

export function Discover() {
  const router = useRouter();
  const search = parseSearch(useSearchParams());
  const query = searchToQuery(search);
  const related = relatedTo(search.query);

  return (
    <div className="discover">
      <SearchBox value={search.query} placeholder="Search a place, style or dream" onSearch={(text) => router.push(hrefFor({ ...search, query: text }))} />

      {query === "" && <DiscoverStart />}
      {related.length > 0 && (
        <div className="related"><span className="muted">Related</span> <IdeaLinks ideas={related} label="Related searches" /></div>
      )}

      {query !== "" && <nav aria-label="Categories" className="chips">
        {CATEGORIES.map((c) => (
          <Link key={c.id} href={hrefFor({ ...search, category: c.id })} aria-current={c.id === search.category ? "true" : undefined}>{c.label}</Link>
        ))}
      </nav>}

      <div className="filters">
        <label>Shape{" "}
          <select value={search.orientation} onChange={(e) => router.push(hrefFor({ ...search, orientation: e.target.value }))}>
            <option value="">Any</option>
            {ORIENTATIONS.map((o) => <option key={o} value={o}>{capital(o)}</option>)}
          </select>
        </label>
        <label>Colour{" "}
          <select value={search.color} onChange={(e) => router.push(hrefFor({ ...search, color: e.target.value }))}>
            <option value="">Any</option>
            {COLORS.map((c) => <option key={c} value={c}>{capital(c)}</option>)}
          </select>
        </label>
        {query && <Link href="/discover">Clear search and filters</Link>}
      </div>

      <Results key={query} query={query} />
    </div>
  );
}

const CONNECTION_PROBLEM = "Couldn’t load images. Check your connection and try again.";

function Results({ query }: { query: string }) {
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [problem, setProblem] = useState("");
  const [result, setResult] = useState<ImageResponse | null>(null);
  const moreRef = useRef<HTMLButtonElement>(null);
  const snapshot = useLibrary();
  const tools = useImageTools(snapshot.status === "ready" ? snapshot.library : null);

  useEffect(() => {
    const controller = new AbortController();
    setStatus("loading");
    fetch(`/api/images?${query}&page=${page}`, { signal: controller.signal })
      .then(async (response) => {
        const body = await response.json().catch(() => null);
        if (controller.signal.aborted) return;
        if (!response.ok || !body) {
          setProblem(body?.error ?? CONNECTION_PROBLEM);
          setStatus("error");
          return;
        }
        // Sources can repeat an image on a later page. Show each one once.
        setResult((previous) => {
          const images: ImageAsset[] = previous?.images ?? [];
          const shown = new Set(images.map((i) => i.id));
          return { ...body, images: [...images, ...body.images.filter((i: ImageAsset) => !shown.has(i.id))] };
        });
        setStatus("ready");
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setProblem(CONNECTION_PROBLEM);
        setStatus("error");
      });
    return () => controller.abort();
  }, [query, page, attempt]);

  const nextPage = status === "ready" ? result?.nextPage : null;
  useEffect(() => {
    const button = moreRef.current;
    if (!button || !nextPage) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setPage(nextPage), { rootMargin: "600px" });
    observer.observe(button);
    return () => observer.disconnect();
  }, [nextPage, result]);

  const images = result?.images ?? [];
  // The starter photos put real matches first and other ideas after them.
  const matches = result?.matches;
  const words = new URLSearchParams(query).get("q");

  return (
    <>
      {result?.provider === "starter" && (
        <p className="banner"><strong>Starter photos.</strong> This is a small set that comes with VOW. To search millions of photos for anything you type, add a free Pexels key (see the README).</p>
      )}
      {result?.provider === "pexels" && (
        <p className="muted"><a href="https://www.pexels.com" target="_blank" rel="noreferrer">Photos provided by Pexels</a></p>
      )}
      {snapshot.status === "ready" && snapshot.library.saved.length > 0 && (
        <NextStep href="/boards" link="Make a board">{`You’ve saved ${count(snapshot.library.saved.length, "image")}. Got enough for a vibe?`}</NextStep>
      )}
      {snapshot.status === "unavailable" && <p role="alert" className="error">Your browser is blocking storage, so you can look but not save.</p>}

      {status === "ready" && images.length === 0 && (
        <Empty title="No images found">That search didn’t eat. Try fewer words, or <Link href="/discover">clear your search and filters</Link>.</Empty>
      )}
      {matches !== undefined && images.length > 0 && (
        <p className="match-count">
          {matches === 0
            ? <>None of the starter photos match “{words}”, so here are some others.</>
            : <>{matches} {matches === 1 ? "photo matches" : "photos match"} “{words}”.</>}
        </p>
      )}
      {matches ? <Masonry images={images.slice(0, matches)} actions={tools.card} onOpen={tools.open} /> : null}
      {matches && images.length > matches ? <h2 className="more-heading">More to explore</h2> : null}
      <Masonry images={images.slice(matches ?? 0)} actions={tools.card} onOpen={tools.open} />
      {status === "loading" && !images.length && <MasonrySkeleton />}

      <div className="results-end">
        {status === "loading" && <p role="status">Loading images…</p>}
        {status === "error" && (
          <div role="alert">
            <p className="error">{problem}</p>
            <button type="button" onClick={() => setAttempt((n) => n + 1)}>Try again</button>
          </div>
        )}
        {nextPage && <button ref={moreRef} type="button" onClick={() => setPage(nextPage)}>Load more</button>}
        {status === "ready" && !nextPage && images.length > 0 && <p className="muted">That’s everything: {images.length} images.</p>}
      </div>
      {tools.ui}
    </>
  );
}
