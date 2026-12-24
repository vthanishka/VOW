"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Pencil, Plus, Star, Sticker as StickerIcon, Trash2 } from "lucide-react";
import { FormDialog } from "@/components/dialog";
import { Parts } from "@/components/parts";
import { Credit, Picture } from "@/components/picture";
import { materialParts, PAPERS, paperParts } from "@/lib/materials";
import { STICKERS } from "@/lib/stickers";
import type { Library, Memory, Yearbook } from "@/lib/types";
import type { Change } from "@/lib/use-library";
import { chapterOf, editChapter, memoriesOf, monthOf, MONTHS, toggleHighlight } from "@/lib/yearbooks";
import { dayOf } from "./dates";
import { MonthlyRecord } from "./monthly-record";
import { PageStickers } from "./stickers";

const STICKER_COLORS = ["#754a35", "#d79a94", "#a9b79f", "#d9b85f", "#9fb4c4"];
const TAPE_COLORS = ["#e8cfae", "#d9a79f", "#b7c4ad", "#e3cd85"];

/** A strip of tape holding something to the page. */
const Tape = ({ n }: { n: number }) => (
  <svg className="tape" viewBox="0 0 120 32" aria-hidden><Parts parts={materialParts(n % 3 === 1 ? "striped" : "tape", 120, 32, TAPE_COLORS[n % TAPE_COLORS.length])} /></svg>
);

/** One month as a scrapbook spread: memories on the left page, the month's record on the right. */
export function ChapterSpread({ library, yearbook, month, run, say, onAdd, onEdit, onDelete }: {
  library: Library; yearbook: Yearbook; month: number;
  run: (change: Change, message: string) => void; say: (message: string) => void;
  onAdd: () => void; onEdit: (memory: Memory) => void; onDelete: (memory: Memory) => void;
}) {
  const [decorating, setDecorating] = useState(false);
  const [naming, setNaming] = useState(false);
  const chapter = chapterOf(yearbook, month);
  const memories = memoriesOf(library, yearbook.id).filter((m) => monthOf(m) === month);
  const change = (edit: Parameters<typeof editChapter>[3], message: string) => run((l) => editChapter(l, yearbook.id, month, edit), message);
  const link = (m: number) => `/yearbook/${yearbook.year}?month=${m + 1}`;

  return (
    <>
      <nav aria-label="Months" className="month-tabs">
        {MONTHS.map((name, i) => (
          <Link key={name} href={link(i)} scroll={false} aria-current={i === month ? "page" : undefined} aria-label={name}>{name.slice(0, 3)}</Link>
        ))}
      </nav>
      <div className="spread" key={month}>
        <section className="page left-page" aria-labelledby="chapter-title">
          {chapter.paper !== "plain" && <svg className="page-paper" aria-hidden><Parts parts={paperParts(chapter.paper, 1400, 2600, 26)} /></svg>}
          <header>
            <p className="chapter-month">{MONTHS[month]}</p>
            <h2 id="chapter-title">{chapter.title || MONTHS[month]}</h2>
            {chapter.subtitle && <p className="chapter-subtitle">{chapter.subtitle}</p>}
          </header>
          {memories.length === 0 && <p className="blank-page">A blank page. So, what’s the lore? Add a trip, a birthday, or an ordinary day you’d like to keep.</p>}
          <ul className="collage">
            {memories.map((m, i) => (
              <li key={m.id} className={m.imageIds.length ? "pasted-photo" : m.category === "Occasion" || m.category === "Place" ? "pasted-ticket" : "pasted-note"} data-highlight={m.highlight || undefined}>
                <Tape n={i} />
                {m.imageIds.length > 0 && (
                  <div className="photo-set" data-count={Math.min(m.imageIds.length, 4)}>
                    {m.imageIds.slice(0, 4).map((id) => <Picture key={id} image={library.images[id]} />)}
                  </div>
                )}
                <p className="memory-meta">{dayOf(m.date)}{m.location && `, ${m.location}`}</p>
                <h3>{m.title}</h3>
                {m.note && <p className="memory-note">{m.note}</p>}
                {m.tags.length > 0 && <p className="tags">{m.tags.map((t) => <span key={t}>{t}</span>)}</p>}
                <BoardLink library={library} memory={m} />
                {m.imageIds.map((id) => library.images[id].provider !== "upload" && <Credit key={id} image={library.images[id]} />)}
                <div className="memory-actions">
                  <button type="button" className="icon-button" aria-label={`Highlight ${m.title}`} title="A highlight of the year" aria-pressed={m.highlight}
                    onClick={() => run((l) => toggleHighlight(l, m.id), m.highlight ? `Took “${m.title}” out of Year in Review.` : `Core memory! “${m.title}” is in Year in Review.`)}><Star size={14} aria-hidden /></button>
                  <button type="button" className="icon-button" aria-label={`Edit ${m.title}`} title="Edit" onClick={() => onEdit(m)}><Pencil size={14} aria-hidden /></button>
                  <button type="button" className="icon-button" aria-label={`Delete ${m.title}`} title="Delete" onClick={() => onDelete(m)}><Trash2 size={14} aria-hidden /></button>
                </div>
              </li>
            ))}
          </ul>
          <PageStickers stickers={chapter.stickers} editing={decorating} onChange={(stickers) => change(() => ({ stickers }), "Moved your stickers.")} />
          <div className="page-tools">
            <button type="button" className="primary" onClick={onAdd}><Plus size={16} aria-hidden /> Add a memory</button>
            <button type="button" onClick={() => setNaming(true)}>Name this chapter</button>
            <button type="button" aria-pressed={decorating} onClick={() => setDecorating(!decorating)}><StickerIcon size={16} aria-hidden /> Decorate</button>
          </div>
          {decorating && (
            <div className="decorate">
              <label>Paper{" "}
                <select value={chapter.paper} onChange={(e) => { const paper = PAPERS.find((p) => p.id === e.target.value)!; change(() => ({ paper: paper.id }), `${paper.label} paper.`); }}>
                  {PAPERS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                </select>
              </label>
              <div className="sticker-choices" role="group" aria-label="Stickers">
                {STICKERS.filter((s) => s.id !== "tape").map((s, i) => (
                  <button key={s.id} type="button" aria-label={`Add ${s.label.toLowerCase()} sticker`} title={s.label} onClick={() => change((c) => ({
                    stickers: [...c.stickers, {
                      id: crypto.randomUUID(), sticker: s.id, color: STICKER_COLORS[(i + c.stickers.length) % STICKER_COLORS.length],
                      x: 82 - (c.stickers.length % 4) * 14, y: 10 + (c.stickers.length % 3) * 5, rotation: ((c.stickers.length * 17) % 31) - 15,
                    }],
                  }), `Added a ${s.label.toLowerCase()}. Drag it where you like.`)}>
                    <svg viewBox="0 0 100 100" aria-hidden fill={STICKER_COLORS[i % STICKER_COLORS.length]}><path d={s.path} /></svg>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
        <section className="page right-page" aria-label={`${MONTHS[month]} record`}>
          <MonthlyRecord library={library} yearbook={yearbook} month={month} run={run} say={say} />
        </section>
      </div>
      <div className="page-turns">
        {month > 0 ? <Link href={link(month - 1)} scroll={false}><ChevronLeft size={16} aria-hidden /> {MONTHS[month - 1]}</Link> : <span />}
        {month < 11 && <Link href={link(month + 1)} scroll={false}>{MONTHS[month + 1]} <ChevronRight size={16} aria-hidden /></Link>}
      </div>

      {naming && (
        <FormDialog title={`Name ${MONTHS[month]}`} submitLabel="Save" onClose={() => setNaming(false)}
          change={(l, form) => editChapter(l, yearbook.id, month, () => ({ title: String(form.get("title")).trim(), subtitle: String(form.get("subtitle")).trim() }))}
          onDone={() => say(`Named ${MONTHS[month]}.`)}>
          <div className="fields">
            <label>Title <input name="title" autoFocus autoComplete="off" maxLength={60} placeholder="Little moments" defaultValue={chapter.title} /></label>
            <label>A line underneath <input name="subtitle" autoComplete="off" maxLength={120} defaultValue={chapter.subtitle} /></label>
          </div>
        </FormDialog>
      )}
    </>
  );
}

export function BoardLink({ library, memory }: { library: Library; memory: Memory }) {
  const board = library.boards.find((b) => b.id === memory.boardId);
  return board ? <p className="memory-board">It started with <Link href={`/boards/${board.id}${memory.elementId ? `?item=${memory.elementId}` : ""}`}>{board.name}</Link></p> : null;
}
