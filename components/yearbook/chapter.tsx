"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Eraser, Feather, Palette, PenLine, Pencil, Plus, RotateCw, Star, Sticker as StickerIcon, Trash2, Undo2 } from "lucide-react";
import { Dialog, FormDialog } from "@/components/dialog";
import { Parts } from "@/components/parts";
import { Credit, Picture } from "@/components/picture";
import { materialParts, PAPERS, paperParts } from "@/lib/materials";
import { STICKERS } from "@/lib/stickers";
import type { Library, Memory, Yearbook } from "@/lib/types";
import type { Change } from "@/lib/use-library";
import { achievementsOf, chapterOf, editChapter, emptySpots, memoriesOf, monthOf, MONTHS, movePiece, placesOn, spreadHeight, toggleHighlight, WORDS } from "@/lib/yearbooks";
import { dayOf } from "./dates";
import { Ink, type Pen } from "./ink";
import { LOOKS, lookOf, OBJECTS } from "./looks";
import { MonthlyRecord } from "./monthly-record";
import { Piece } from "./piece";
import { PageStickers } from "./stickers";

const STICKER_COLORS = ["#c4122f", "#ffa9cb", "#ffdf6b", "#7fa6ec", "#8fc79a"];
const TAPE_COLORS = ["#b4cdf6", "#ffa9cb", "#ffdf6b", "#e9f0fd"];
const INKS = [{ color: "#8e1230", label: "Wine" }, { color: "#2b2226", label: "Black" }, { color: "#2f57b8", label: "Blue" }, { color: "#ff7fb0", label: "Pink" }, { color: "#ffffff", label: "White" }];
const NIBS = [{ size: 2, label: "Thin" }, { size: 4, label: "Medium" }, { size: 8, label: "Thick" }];
const IDEAS = ["a trip", "a face you love", "an ordinary day"];

/** A strip of tape holding something to the page. */
const Tape = ({ n }: { n: number }) => (
  <svg className="tape" viewBox="0 0 120 32" aria-hidden><Parts parts={materialParts(n % 3 === 1 ? "striped" : "tape", 120, 32, TAPE_COLORS[n % TAPE_COLORS.length])} /></svg>
);

/** The month's name, set the way its pages are. */
function MonthName({ month, style }: { month: number; style: string }) {
  if (style !== "tiles") return MONTHS[month];
  return <><span className="visually-hidden">{MONTHS[month]}</span><span className="month-tiles" aria-hidden>{[...MONTHS[month]].map((letter, i) => <i key={i}>{letter}</i>)}</span></>;
}

type Tool = "stickers" | "pen" | "look" | null;

/** One month as an open scrapbook. Everything on it can be picked up and put somewhere else. */
export function ChapterSpread({ library, yearbook, month, run, say, onAdd, onEdit, onDelete }: {
  library: Library; yearbook: Yearbook; month: number;
  run: (change: Change, message: string) => void; say: (message: string) => void;
  onAdd: () => void; onEdit: (memory: Memory) => void; onDelete: (memory: Memory) => void;
}) {
  const [tool, setTool] = useState<Tool>(null);
  const [pen, setPen] = useState<Pen>({ color: INKS[0].color, size: 4, erasing: false });
  const [dialog, setDialog] = useState<"name" | "words" | null>(null);
  const [turned, setTurned] = useState<string[]>([]);
  const chapter = chapterOf(yearbook, month);
  const memories = memoriesOf(library, yearbook.id).filter((m) => monthOf(m) === month);
  const rows = achievementsOf(library, yearbook.id, month);
  const places = placesOn(chapter, memories.map((m) => m.id));
  const height = spreadHeight(places);
  const look = lookOf(month, chapter.look);
  const ink = chapter.ink ?? [];
  const change = (edit: Parameters<typeof editChapter>[3], message: string) => run((l) => editChapter(l, yearbook.id, month, edit), message);
  const link = (m: number) => `/yearbook/${yearbook.year}?month=${m + 1}`;
  const turnOver = (id: string) => setTurned((ids) => (ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id]));
  const pick = (next: Tool) => setTool(tool === next ? null : next);
  const addSticker = (id: string, label: string, i: number) => change((c) => ({
    stickers: [...c.stickers, {
      id: crypto.randomUUID(), sticker: id, color: STICKER_COLORS[(i + c.stickers.length) % STICKER_COLORS.length],
      x: 58 + (c.stickers.length % 4) * 9, y: 66 + (c.stickers.length % 3) * 9, rotation: ((c.stickers.length * 17) % 31) - 15,
    }],
  }), `Added a ${label.toLowerCase()}. Drag it where you like.`);

  return (
    <>
      <div className="scrap-swipe">
        <div className="scrap-box">
          <div className="spread scrapbook" key={month} data-look={look.id} style={{ height: `${height}cqw` }}>
            <section className="page left-page" aria-labelledby="chapter-title">
              {chapter.paper !== "plain" && <svg className="page-paper" aria-hidden><Parts parts={paperParts(chapter.paper, 1400, 2600, 26)} /></svg>}
              <header className="scrap-title" data-style={look.title}>
                {chapter.title && <p className="chapter-month">{MONTHS[month]}</p>}
                <h2 id="chapter-title">{chapter.title || <MonthName month={month} style={look.title} />}</h2>
                {chapter.subtitle && <p className="chapter-subtitle">{chapter.subtitle}</p>}
              </header>
              {month > 0 && <Link className="page-turn" href={link(month - 1)} scroll={false}><ChevronLeft size={16} aria-hidden /> {MONTHS[month - 1]}</Link>}
            </section>
            <section className="page right-page" aria-label={`${MONTHS[month]}, right page`}>
              {month < 11 && <Link className="page-turn" href={link(month + 1)} scroll={false}>{MONTHS[month + 1]} <ChevronRight size={16} aria-hidden /></Link>}
            </section>

            <ul className="scrap-layer" aria-label={`On the pages of ${MONTHS[month]}`}>
              {emptySpots(memories.length, IDEAS.length).map((p) => (
                <li key={p.id} className="scrap-empty" style={{ left: `${p.x}cqw`, top: `${p.y}cqw`, width: `${p.width}cqw`, rotate: `${p.rotation}deg` }}>
                  <button type="button" onClick={onAdd}><span><Plus size={22} aria-hidden /></span>{IDEAS[Number(p.id.slice(6))]}</button>
                </li>
              ))}
              {places.map((place, order) => {
                const onMove = (next: typeof place) => run((l) => movePiece(l, yearbook.id, month, next), "");
                if (place.id === WORDS) {
                  return (
                    <Piece key={WORDS} place={place} order={order + 1} name="my words" kind="scrap-words" onMove={onMove} onOpen={() => setDialog("words")}>
                      <h3>in my words</h3>
                      {chapter.reflection && <p className="scrap-reflection">{chapter.reflection}</p>}
                      {rows.length > 0 && <ul>{rows.slice(0, 5).map((r) => <li key={r.id}><small>{r.category}</small><mark>{r.title || r.note || r.category}</mark></li>)}</ul>}
                      {!chapter.reflection && !rows.length && <p className="scrap-reflection">How did {MONTHS[month]} feel?</p>}
                      <button type="button" className="scrap-write" onClick={() => setDialog("words")}>{rows.length > 5 ? `Read all ${rows.length}` : chapter.reflection || rows.length ? "Keep writing" : "Write something"}</button>
                    </Piece>
                  );
                }
                const i = memories.findIndex((m) => m.id === place.id), m = memories[i];
                const photos = m.imageIds.length > 0, over = turned.includes(m.id);
                const credits = m.imageIds.filter((id) => library.images[id].provider !== "upload");
                const more = <>
                  {m.tags.length > 0 && <p className="tags">{m.tags.map((t) => <span key={t}>{t}</span>)}</p>}
                  <BoardLink library={library} memory={m} />
                </>;
                return (
                  <Piece key={m.id} place={place} order={order + 1} name={m.title} kind={photos ? "scrap-photo" : i % 2 ? "scrap-note scrap-note-pink" : "scrap-note"}
                    onMove={onMove} onOpen={() => photos && turnOver(m.id)}
                    tools={<>
                      {photos && <button type="button" className="icon-button" aria-label={`Turn over ${m.title}`} title="Turn over" aria-pressed={over} onClick={() => turnOver(m.id)}><RotateCw size={14} aria-hidden /></button>}
                      <button type="button" className="icon-button scrap-star" aria-label={`Highlight ${m.title}`} title="A highlight of the year" aria-pressed={m.highlight}
                        onClick={() => run((l) => toggleHighlight(l, m.id), m.highlight ? `Took “${m.title}” out of Year in Review.` : `Core memory! “${m.title}” is in Year in Review.`)}><Star size={14} aria-hidden /></button>
                      <button type="button" className="icon-button" aria-label={`Edit ${m.title}`} title="Edit" onClick={() => onEdit(m)}><Pencil size={14} aria-hidden /></button>
                      <button type="button" className="icon-button" aria-label={`Delete ${m.title}`} title="Delete" onClick={() => onDelete(m)}><Trash2 size={14} aria-hidden /></button>
                    </>}>
                    <Tape n={i} />
                    {photos ? (
                      <div className="scrap-flip" data-over={over || undefined}>
                        <div className="scrap-front" inert={over}>
                          <div className="photo-set" data-count={Math.min(m.imageIds.length, 4)}>{m.imageIds.slice(0, 4).map((id) => <Picture key={id} image={library.images[id]} />)}</div>
                          <h3>{m.title}</h3>
                          <p className="memory-meta">{dayOf(m.date)}{m.location && `, ${m.location}`}</p>
                        </div>
                        <div className="scrap-back" inert={!over}>
                          <p className="memory-note">{m.note || "Nothing written on the back yet."}</p>
                          {more}
                          {credits.map((id) => <Credit key={id} image={library.images[id]} />)}
                        </div>
                      </div>
                    ) : <><h3>{m.title}</h3>{m.note && <p className="memory-note">{m.note}</p>}<p className="memory-meta">{dayOf(m.date)}{m.location && `, ${m.location}`}</p>{more}</>}
                  </Piece>
                );
              })}
            </ul>
            <Ink lines={ink} height={height} pen={tool === "pen" ? pen : null} onChange={(lines) => change(() => ({ ink: lines }), "")} />
            <PageStickers stickers={chapter.stickers} height={height} editing={tool === "stickers"} onChange={(stickers) => change(() => ({ stickers }), "")} />
          </div>
        </div>
      </div>

      <div className="scrap-dock">
        {tool === "stickers" && (
          <div className="dock-panel" role="group" aria-label="Stickers">
            {OBJECTS.map((o, i) => <button key={o.id} type="button" className="dock-thing" aria-label={`Add ${o.label.toLowerCase()}`} title={o.label} onClick={() => addSticker(o.id, o.label, i)}><img src={`/desk/${o.id}.webp`} alt="" /></button>)}
            {STICKERS.filter((s) => s.id !== "tape").map((s, i) => (
              <button key={s.id} type="button" className="dock-thing" aria-label={`Add ${s.label.toLowerCase()} sticker`} title={s.label} onClick={() => addSticker(s.id, s.label, i)}>
                <svg viewBox="0 0 100 100" aria-hidden fill={STICKER_COLORS[i % STICKER_COLORS.length]}><path d={s.path} /></svg>
              </button>
            ))}
          </div>
        )}
        {tool === "pen" && (
          <div className="dock-panel" role="group" aria-label="Pen">
            {INKS.map((c) => <button key={c.color} type="button" className="dock-ink" aria-label={`${c.label} ink`} title={c.label} aria-pressed={!pen.erasing && pen.color === c.color} style={{ background: c.color }} onClick={() => setPen({ ...pen, color: c.color, erasing: false })} />)}
            {NIBS.map((n) => <button key={n.size} type="button" className="dock-nib" aria-label={`${n.label} line`} title={n.label} aria-pressed={!pen.erasing && pen.size === n.size} onClick={() => setPen({ ...pen, size: n.size, erasing: false })}><i style={{ width: 4 + n.size * 1.6, height: 4 + n.size * 1.6 }} /></button>)}
            <button type="button" aria-pressed={pen.erasing} onClick={() => setPen({ ...pen, erasing: !pen.erasing })}><Eraser size={16} aria-hidden /> Erase</button>
            <button type="button" disabled={!ink.length} onClick={() => change((c) => ({ ink: (c.ink ?? []).slice(0, -1) }), "")}><Undo2 size={16} aria-hidden /> Undo line</button>
          </div>
        )}
        {tool === "look" && (
          <div className="dock-panel" role="group" aria-label="Page look">
            {LOOKS.map((l) => <button key={l.id} type="button" className="dock-look" data-look={l.id} aria-label={l.label} title={l.label} aria-pressed={l.id === look.id} onClick={() => change(() => ({ look: l.id }), `${l.label} pages.`)}><i className="look-swatch" /></button>)}
            <label>Lines{" "}
              <select value={chapter.paper} onChange={(e) => { const paper = PAPERS.find((p) => p.id === e.target.value)!; change(() => ({ paper: paper.id }), `${paper.label} paper.`); }}>
                {PAPERS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
              </select>
            </label>
            <button type="button" onClick={() => setDialog("name")}>Name this chapter</button>
          </div>
        )}
        <div className="dock-row" role="toolbar" aria-label="Scrapbook tools">
          <button type="button" className="primary" onClick={onAdd}><Plus size={17} aria-hidden /> Add a memory</button>
          <button type="button" onClick={() => setDialog("words")}><Feather size={17} aria-hidden /> <span>My words</span></button>
          <button type="button" aria-pressed={tool === "stickers"} onClick={() => pick("stickers")}><StickerIcon size={17} aria-hidden /> <span>Stickers</span></button>
          <button type="button" aria-pressed={tool === "pen"} onClick={() => pick("pen")}><PenLine size={17} aria-hidden /> <span>Pen</span></button>
          <button type="button" aria-pressed={tool === "look"} onClick={() => pick("look")}><Palette size={17} aria-hidden /> <span>Page look</span></button>
        </div>
      </div>

      {dialog === "words" && (
        <Dialog title={`${MONTHS[month]} in my words`} onClose={() => setDialog(null)}>
          <MonthlyRecord library={library} yearbook={yearbook} month={month} run={run} say={say} />
          <div className="actions"><button type="button" className="primary" onClick={() => setDialog(null)}>Done</button></div>
        </Dialog>
      )}
      {dialog === "name" && (
        <FormDialog title={`Name ${MONTHS[month]}`} submitLabel="Save" onClose={() => setDialog(null)}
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
