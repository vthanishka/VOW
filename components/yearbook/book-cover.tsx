import { Cover } from "@/components/picture";
import type { Library, Yearbook } from "@/lib/types";
import { memoriesOf } from "@/lib/yearbooks";

/** A book standing on its own: its chosen cover, or the first photo inside until there is one. */
export function BookCover({ library, yearbook }: { library: Library; yearbook: Yearbook }) {
  const memories = memoriesOf(library, yearbook.id).filter((m) => m.imageIds.length);
  const imageId = yearbook.coverId ?? (memories.find((m) => m.highlight) ?? memories[0])?.imageIds[0];
  return (
    <span className="book" aria-hidden>
      <span className="book-year">{yearbook.year}</span>
      {imageId && <span className="book-photo"><Cover image={library.images[imageId]} /></span>}
    </span>
  );
}
