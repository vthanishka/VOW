"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { IDEA_CARDS, IdeaLinks } from "@/components/discover-start";
import { useImageTools } from "@/components/image-tools";
import { Empty } from "@/components/library-gate";
import { Masonry, MasonrySkeleton } from "@/components/masonry";
import { PageTop } from "@/components/page-top";
import { SearchBox } from "@/components/search-box";
import { relatedTo } from "@/lib/images/ideas";
import { CATEGORIES, newSearch, parseSearch, searchToQuery, type ImageResponse, type ImageSearch } from "@/lib/images/search";
import type { ImageAsset } from "@/lib/types";
import { useLibrary } from "@/lib/use-library";

const hrefFor = (search: ImageSearch) => {
  const query = searchToQuery(search);
  return query ? `/discover?${query}` : "/discover";
};

export function Discover() {
  const router = useRouter();
  // There are no shape or colour filters on this page, so older links that carry one shouldn't hide photos.
  const search = { ...parseSearch(useSearchParams()), orientation: "", color: "" };
  const query = searchToQuery(search);
  const related = relatedTo(search.query);

  return (
    <>
      <PageTop title="Discover">
        <SearchBox value={search.query} placeholder="What’s the vibe today?" onSearch={(text) => router.push(hrefFor(newSearch(search, text)))} />
      </PageTop>
      <nav aria-label="Categories" className="chips">
        {CATEGORIES.map((c) => (
          <Link key={c.id} href={hrefFor({ ...search, category: c.id })} aria-current={c.id === search.category ? "true" : undefined}>{c.label}</Link>
        ))}
      </nav>
      <div className="pane wall" key={query}>
        {related.length > 0 && <IdeaLinks ideas={related} label="Related searches" />}
        <Results query={query} />
      </div>
    </>
  );
}

/** The photo wall scrolls by itself on big screens. On small ones the whole page does. */
const scrollerOf = (element: Element) => {
  const wall = element.closest(".wall");
  return wall && getComputedStyle(wall).overflowY === "auto" ? wall : null;
};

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

  const words = parseSearch(new URLSearchParams(query)).query;
  // After the photos that fit a search, our own set only has unrelated ones left.
  const nextPage = status === "ready" && !(words && result?.matches !== undefined && (result?.images.length ?? 0) > result.matches + (result.close ?? 0)) ? result?.nextPage : null;
  useEffect(() => {
    const button = moreRef.current;
    if (!button || !nextPage) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setPage(nextPage), { root: scrollerOf(button), rootMargin: "900px" });
    observer.observe(button);
    return () => observer.disconnect();
  }, [nextPage, result]);

  const images = result?.images ?? [];
  // The starter photos put real matches first and other ideas after them.
  const matches = result?.matches, wanted = matches === undefined ? images.length : matches + (result?.close ?? 0);

  return (
    <>
      {snapshot.status === "unavailable" && <p role="alert" className="error">Your browser is blocking storage, so you can look but not save.</p>}

      {status === "ready" && images.length === 0 && (
        <Empty title="No images found">That search didn’t eat. Try fewer words, or <Link href="/discover">start again</Link>.</Empty>
      )}
      {status === "ready" && result?.resting && words && <p className="match-count">Photo search has used up this hour’s requests, so this is only what VOW’s own photos have. Try “{words}” again in a while.</p>}
      {words && matches === 0 && wanted > 0 && !result?.resting && <p className="match-count">No exact match for “{words}” in VOW’s own photos yet, so here’s the closest.</p>}
      {status === "ready" && words && wanted === 0 && images.length > 0 && (
        <Empty title={`No photos of “${words}” yet`}>{result?.resting ? "They’ll be back soon." : "Try another word"}, or <Link href="/discover">see what’s on the wall</Link>.</Empty>
      )}
      {wanted > 0 && <Masonry images={images.slice(0, wanted)} actions={tools.card} onOpen={tools.open} between={query ? undefined : IDEA_CARDS} />}
      {!words && wanted > 0 && images.length > wanted && <h2 className="more-heading">More to explore</h2>}
      {/* A search only shows what fits it. Unrelated photos under it look like wrong answers. */}
      {!words && images.length > wanted && <Masonry images={images.slice(wanted)} actions={tools.card} onOpen={tools.open} />}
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
        {status === "ready" && !nextPage && wanted > 0 && <p className="muted">That’s everything: {words ? wanted : images.length} images.</p>}
        {result?.provider === "starter" && <p className="muted">{result.resting ? "The photo search is catching its breath, so these are VOW’s own photos. Try again in a bit." : "These are the photos that come with VOW."}</p>}
        {result?.provider === "unsplash" && <p className="muted">Photos from <a href="https://unsplash.com/?utm_source=vow&utm_medium=referral" target="_blank" rel="noreferrer">Unsplash</a></p>}
        {result?.provider === "pexels" && <p className="muted"><a href="https://www.pexels.com" target="_blank" rel="noreferrer">Photos provided by Pexels</a></p>}
      </div>
      {tools.ui}
    </>
  );
}
