"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Bookmark, FolderPlus, Search, ShoppingBasket } from "lucide-react";
import { AddToDialog } from "@/components/add-to-dialog";
import { DiscoverStart, IdeaLinks } from "@/components/discover-start";
import { Empty, Notice } from "@/components/library-gate";
import { Masonry } from "@/components/masonry";
import { titleOf } from "@/components/picture";
import { addToBasket, removeFromBasket, saveImages, unsaveImages } from "@/lib/collecting";
import { ALL_IDEAS, relatedTo } from "@/lib/images/ideas";
import { CATEGORIES, COLORS, ORIENTATIONS, parseSearch, searchToQuery, type ImageResponse, type ImageSearch } from "@/lib/images/search";
import type { ImageAsset } from "@/lib/types";
import { useLibrary, useNotice } from "@/lib/use-library";

const hrefFor = (search: ImageSearch) => {
  const query = searchToQuery(search);
  return query ? `/discover?${query}` : "/discover";
};
const capital = (word: string) => word[0].toUpperCase() + word.slice(1);

export function Discover() {
  const router = useRouter();
  const search = parseSearch(useSearchParams());
  const [text, setText] = useState(search.query);
  // Keeps the box right when Back, Forward or a link changes the search.
  useEffect(() => setText(search.query), [search.query]);

  function submit(event: FormEvent) {
    event.preventDefault();
    router.push(hrefFor({ ...search, query: text.trim() }));
  }
  const query = searchToQuery(search);
  const related = relatedTo(search.query);

  return (
    <>
      <form role="search" className="search-form" onSubmit={submit}>
        <input type="search" aria-label="Search images" placeholder="Search a place, style or dream" list="search-ideas" maxLength={100} value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit" className="primary"><Search size={16} aria-hidden /> Search</button>
        <datalist id="search-ideas">{ALL_IDEAS.map((idea) => <option key={idea} value={idea} />)}</datalist>
      </form>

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
    </>
  );
}

const CONNECTION_PROBLEM = "Couldn’t load images. Check your connection and try again.";

function Results({ query }: { query: string }) {
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [problem, setProblem] = useState("");
  const [result, setResult] = useState<ImageResponse | null>(null);
  const [adding, setAdding] = useState<ImageAsset | null>(null);
  const moreRef = useRef<HTMLButtonElement>(null);
  const { notice, say, run } = useNotice();
  const snapshot = useLibrary();
  const library = snapshot.status === "ready" ? snapshot.library : null;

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
  const saved = new Set(library?.saved.map((e) => e.imageId));
  const basket = new Set(library?.basket.map((e) => e.imageId));
  // The starter photos put real matches first and other ideas after them.
  const matches = result?.matches;
  const words = new URLSearchParams(query).get("q");

  const actions = (image: ImageAsset) => {
    const title = titleOf(image);
    const isSaved = saved.has(image.id);
    const inBasket = basket.has(image.id);
    return (
      <>
        <button type="button" disabled={!library} aria-pressed={isSaved} aria-label={`Save ${title}`} title={isSaved ? "Remove from Saved" : "Save"}
          onClick={() => isSaved ? run((l) => unsaveImages(l, [image.id]), `Removed “${title}” from Saved.`) : run((l) => saveImages(l, [image]), `Saved “${title}”.`)}>
          <Bookmark size={16} aria-hidden fill={isSaved ? "currentColor" : "none"} />
        </button>
        <button type="button" disabled={!library} aria-pressed={inBasket} aria-label={`Basket ${title}`} title={inBasket ? "Remove from Basket" : "Add to Basket"}
          onClick={() => inBasket ? run((l) => removeFromBasket(l, [image.id]), `Removed “${title}” from Basket.`) : run((l) => addToBasket(l, [image]), `Added “${title}” to Basket.`)}>
          <ShoppingBasket size={16} aria-hidden />
        </button>
        <button type="button" disabled={!library} aria-label={`Add ${title} to a collection or board`} onClick={() => setAdding(image)}>
          <FolderPlus size={16} aria-hidden /> Add to…
        </button>
      </>
    );
  };

  return (
    <>
      {result?.provider === "starter" && (
        <p className="banner"><strong>Starter photos.</strong> This is a small set that comes with VOW. To search millions of photos for anything you type, add a free Pexels key (see the README).</p>
      )}
      {result?.provider === "pexels" && (
        <p className="muted"><a href="https://www.pexels.com" target="_blank" rel="noreferrer">Photos provided by Pexels</a></p>
      )}
      {snapshot.status === "unavailable" && <p role="alert" className="error">Your browser is blocking storage, so you can look but not save.</p>}
      <div className="sticky-notice"><Notice notice={notice} /></div>

      {status === "ready" && images.length === 0 && (
        <Empty title="No images found">Try fewer words, or clear a filter.</Empty>
      )}
      {matches !== undefined && images.length > 0 && (
        <p className="match-count">
          {matches === 0
            ? <>None of the starter photos match “{words}”, so here are some others.</>
            : <>{matches} {matches === 1 ? "photo matches" : "photos match"} “{words}”.</>}
        </p>
      )}
      {matches ? <Masonry images={images.slice(0, matches)} actions={actions} /> : null}
      {matches && images.length > matches ? <h2 className="more-heading">More to explore</h2> : null}
      <Masonry images={images.slice(matches ?? 0)} actions={actions} />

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

      {adding && library && <AddToDialog library={library} images={[adding]} onDone={say} onClose={() => setAdding(null)} />}
    </>
  );
}
