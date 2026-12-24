"use client";

import { useState } from "react";
import { Picture } from "@/components/picture";
import type { Library, Memory, Yearbook } from "@/lib/types";
import { memoriesOf, monthOf, MONTHS } from "@/lib/yearbooks";
import { BoardLink } from "./chapter";
import { dayOf } from "./dates";

const ALL = "all";
const unique = (items: string[]) => [...new Set(items)].sort((a, b) => a.localeCompare(b));

/** The same memories as the chapters, in one long line, with ways to find one. */
export function Timeline({ library, yearbook, onEdit }: { library: Library; yearbook: Yearbook; onEdit: (memory: Memory) => void }) {
  const [filter, setFilter] = useState({ words: "", year: yearbook.id, month: ALL, about: ALL });
  const books = filter.year === ALL ? [...library.yearbooks].reverse() : library.yearbooks.filter((y) => y.id === filter.year);
  const all = books.flatMap((y) => memoriesOf(library, y.id));
  const words = filter.words.trim().toLowerCase();
  const shown = all.filter((m) =>
    (filter.month === ALL || monthOf(m) === Number(filter.month)) &&
    (filter.about === ALL || m.category === filter.about || m.tags.includes(filter.about)) &&
    [m.title, m.note, m.location, ...m.tags].join(" ").toLowerCase().includes(words));

  const groups = new Map<string, Memory[]>();
  for (const m of shown) groups.set(m.date.slice(0, 7), [...(groups.get(m.date.slice(0, 7)) ?? []), m]);
  const set = (change: Partial<typeof filter>) => setFilter({ ...filter, ...change });
  const kinds = unique(all.map((m) => m.category)), tags = unique(all.flatMap((m) => m.tags)).filter((t) => !kinds.includes(t));

  return (
    <>
      <div className="toolbar timeline-filters">
        <input type="search" aria-label="Find a memory" placeholder="Find a memory" value={filter.words} onChange={(e) => set({ words: e.target.value })} />
        {library.yearbooks.length > 1 && (
          <select aria-label="Year" value={filter.year} onChange={(e) => set({ year: e.target.value, about: ALL })}>
            {library.yearbooks.map((y) => <option key={y.id} value={y.id}>{y.year}</option>)}
            <option value={ALL}>Every year</option>
          </select>
        )}
        <select aria-label="Month" value={filter.month} onChange={(e) => set({ month: e.target.value })}>
          <option value={ALL}>Every month</option>
          {MONTHS.map((name, i) => <option key={name} value={i}>{name}</option>)}
        </select>
        <select aria-label="Kind or tag" value={filter.about} onChange={(e) => set({ about: e.target.value })}>
          <option value={ALL}>Everything</option>
          <optgroup label="Kind">{kinds.map((k) => <option key={k}>{k}</option>)}</optgroup>
          {tags.length > 0 && <optgroup label="Tag">{tags.map((t) => <option key={t}>{t}</option>)}</optgroup>}
        </select>
      </div>
      {shown.length === 0 && <p>{all.length ? "No memories match. Try fewer filters." : "Memories you add to any month appear here in order."}</p>}
      {[...groups].map(([key, memories]) => (
        <section key={key} aria-labelledby={`t-${key}`}>
          <h2 id={`t-${key}`} className="timeline-month">{MONTHS[Number(key.slice(5)) - 1]}{filter.year === ALL && ` ${key.slice(0, 4)}`}</h2>
          <ol className="timeline">
            {memories.map((m) => (
              <li key={m.id} data-highlight={m.highlight || undefined}>
                <time dateTime={m.date}>{dayOf(m.date)}</time>
                <div>
                  <h3><button type="button" className="text-button" aria-label={`Open ${m.title}`} onClick={() => onEdit(m)}>{m.title}</button></h3>
                  {m.location && <p className="memory-meta">{m.location}</p>}
                  {m.note && <p className="memory-note">{m.note}</p>}
                  <p className="tags"><span>{m.category}</span>{m.tags.map((t) => <span key={t}>{t}</span>)}</p>
                  <BoardLink library={library} memory={m} />
                </div>
                {m.imageIds.length > 0 && <div className="timeline-photo"><Picture image={library.images[m.imageIds[0]]} /></div>}
              </li>
            ))}
          </ol>
        </section>
      ))}
    </>
  );
}
