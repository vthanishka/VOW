"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Search, Upload } from "lucide-react";
import { IMAGE_DRAG_TYPE } from "@/components/editor/drag";
import { Cover, Credit, titleOf } from "@/components/picture";
import { UserError } from "@/lib/names";
import type { ImageAsset, Library } from "@/lib/types";
import { saveUpload } from "@/lib/uploads";

/** Pictures to put on the board: click one to add it, or drag it where you want it. */
export function ImagePanel({ library, workspaceId, found, onFound, onAdd }: {
  library: Library;
  workspaceId: string;
  /** Search results, kept by the editor so dropped ones can be recognised. */
  found: ImageAsset[];
  onFound: (images: ImageAsset[]) => void;
  onAdd: (image: ImageAsset) => void;
}) {
  const collections = library.collections.filter((c) => c.workspaceId === workspaceId);
  const [source, setSource] = useState(library.basket.length ? "basket" : library.saved.length ? "saved" : "search");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState({ query: "", page: 1 });
  const [nextPage, setNextPage] = useState<number | null>(null);
  const latestFound = useRef(found);
  latestFound.current = found;
  const searching = source === "search";

  // Starts with a page of photos, so there's always something to pick.
  useEffect(() => {
    if (!searching) return;
    const controller = new AbortController();
    setBusy(true);
    setMessage("");
    fetch(`/api/images?q=${encodeURIComponent(search.query)}&page=${search.page}`, { signal: controller.signal })
      .then(async (response) => {
        const body = await response.json();
        if (controller.signal.aborted) return;
        if (!response.ok) setMessage(body.error);
        else {
          const before = search.page === 1 ? [] : latestFound.current;
          const shown = new Set(before.map((i) => i.id));
          onFound([...before, ...body.images.filter((i: ImageAsset) => !shown.has(i.id))]);
          setNextPage(body.nextPage);
          if (!body.images.length) setMessage("No images found. Try fewer words.");
          else if (body.matches === 0) setMessage(`No starter photos match “${search.query}”. Here are some others.`);
          else if (body.matches) setMessage(`${body.matches} matching “${search.query}”, then other ideas.`);
        }
        setBusy(false);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setMessage("Couldn’t load images. Check your connection and try again.");
        setBusy(false);
      });
    return () => {
      controller.abort();
      setBusy(false);
    };
  }, [search, searching, onFound]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearch({ query: String(new FormData(event.currentTarget).get("q")).trim(), page: 1 });
  }

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setMessage("");
    for (const file of files) {
      try {
        onAdd(await saveUpload(file));
      } catch (error) {
        setMessage(error instanceof UserError ? error.message : "That photo couldn’t be added.");
      }
    }
    setBusy(false);
  }

  const ids =
    source === "basket" ? library.basket.map((e) => e.imageId)
      : source === "saved" ? library.saved.map((e) => e.imageId)
        : collections.find((c) => c.id === source)?.imageIds ?? [];
  const images = searching ? found : ids.map((id) => library.images[id]);

  return (
    <>
      <label className="button upload-button">
        <Upload size={16} aria-hidden /> Upload photos
        <input type="file" accept="image/*" multiple className="visually-hidden" onChange={(e) => { void upload(e.target.files); e.target.value = ""; }} />
      </label>
      <label className="panel-select">From
        <select value={source} onChange={(e) => { setSource(e.target.value); setMessage(""); }}>
          <option value="search">Search</option>
          <option value="basket">Basket ({library.basket.length})</option>
          <option value="saved">Saved ({library.saved.length})</option>
          {collections.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.imageIds.length})</option>)}
        </select>
      </label>
      {searching && (
        <form role="search" className="panel-search" onSubmit={submit}>
          <input type="search" name="q" aria-label="Search images" placeholder="Search images" maxLength={100} />
          <button type="submit" aria-label="Search"><Search size={16} aria-hidden /></button>
        </form>
      )}
      <p role="status" className="panel-message">{busy ? "Loading…" : message}</p>
      {!busy && !message && images.length === 0 && (
        <p className="muted">{searching ? "No images found." : "Nothing here yet."}</p>
      )}
      <ul className="panel-images">
        {images.map((image) => (
          <li key={image.id}>
            <button type="button" aria-label={`Add ${titleOf(image)}`} title="Click to add, or drag onto the board" draggable
              onDragStart={(e) => { e.dataTransfer.setData(IMAGE_DRAG_TYPE, image.id); e.dataTransfer.effectAllowed = "copy"; }}
              onClick={() => onAdd(image)}>
              <Cover image={image} />
            </button>
            {searching && <Credit image={image} />}
          </li>
        ))}
      </ul>
      {searching && nextPage && !busy && <button type="button" className="panel-more" onClick={() => setSearch({ ...search, page: nextPage })}>More photos</button>}
    </>
  );
}
