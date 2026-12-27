"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { ArrowRight, Clock, Search, X } from "lucide-react";
import { ALL_IDEAS, FIRST_IDEAS } from "@/lib/images/ideas";
import { forgetSearch, forgetSearches, recentSearches, rememberSearch } from "@/lib/recent-searches";

/** The search on Home and Discover: suggestions, recent searches and a clear button. */
export function SearchBox({ value = "", placeholder, onSearch, onText, action, most = 7, className = "" }: {
  value?: string; placeholder: string; onSearch: (query: string) => void;
  /** Hears every change as it's typed. */
  onText?: (text: string) => void;
  /** Words for the search button, in place of its arrow. */
  action?: string;
  /** How many suggestions to show. */
  most?: number; className?: string;
}) {
  const [text, setText] = useState(value);
  const [open, setOpen] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const [active, setActive] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  // Keeps the box right when Back, Forward or a link changes the search.
  useEffect(() => setText(value), [value]);

  useEffect(() => onText?.(text), [text, onText]);

  const words = text.trim().toLowerCase();
  const past = recent.filter((s) => s.toLowerCase().includes(words) && s.toLowerCase() !== words).slice(0, words ? 2 : 4);
  const ideas = (words ? ALL_IDEAS.filter((i) => i.toLowerCase().includes(words) && i.toLowerCase() !== words) : FIRST_IDEAS)
    .filter((i) => !past.some((s) => s.toLowerCase() === i.toLowerCase()));
  const options = [...past, ...ideas].slice(0, most);
  const shown = open && options.length > 0;

  function search(query: string) {
    setText(query);
    setOpen(false);
    setActive(-1);
    rememberSearch(query);
    onSearch(query.trim());
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    search(shown && active >= 0 ? options[active] : text);
  }
  function show() {
    setRecent(recentSearches());
    setOpen(true);
  }
  function forget(query: string) {
    forgetSearch(query);
    setRecent(recentSearches());
    setActive(-1);
    input.current?.focus();
  }
  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape" && shown) {
      event.preventDefault();
      setOpen(false);
      setActive(-1);
    } else if (event.key === "Delete" && shown && active >= 0 && active < past.length) {
      event.preventDefault();
      forget(past[active]);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!shown) return show();
      const step = event.key === "ArrowDown" ? 1 : -1;
      // One stop past either end is the box itself, so what was typed can be reached again.
      const stops = options.length + 1;
      setActive(((active + 1 + step + stops) % stops) - 1);
    }
  }

  return (
    <form role="search" className={`search-box ${className}`} onSubmit={submit}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <Search size={20} strokeWidth={1.5} aria-hidden />
      <input ref={input} type="text" name="q" enterKeyHint="search" role="combobox" aria-label="Search for inspiration" aria-expanded={shown} aria-controls={listId}
        aria-activedescendant={shown && active >= 0 ? `${listId}-${active}` : undefined} aria-autocomplete="list" autoComplete="off" spellCheck={false} maxLength={100}
        placeholder={placeholder} value={text} onFocus={show} onClick={show} onKeyDown={onKeyDown}
        onChange={(e) => { setText(e.target.value); setOpen(true); setActive(-1); }} />
      {text && (
        <button type="button" aria-label="Clear search" title="Clear" onClick={() => { setText(""); setActive(-1); input.current?.focus(); }}><X size={18} aria-hidden /></button>
      )}
      <button type="submit" aria-label={action ?? "Search"}>{action && <span>{action}</span>}<ArrowRight size={20} strokeWidth={1.5} aria-hidden /></button>
      <div className="suggestions" hidden={!shown}>
        <ul id={listId} role="listbox" aria-label="Suggestions">
          {options.map((option, i) => (
            // Pressing, not clicking, so the box doesn't lose focus and close first.
            <li key={option} id={`${listId}-${i}`} role="option" aria-selected={i === active} onPointerDown={(e) => { e.preventDefault(); search(option); }}>
              {i < past.length ? <Clock size={15} aria-hidden /> : <Search size={15} aria-hidden />} <span>{option}</span>
              {/* With a keyboard, the Delete key does this. */}
              {i < past.length && <button type="button" className="forget" tabIndex={-1} aria-label={`Delete recent search: ${option}`} title="Delete this search" onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); }} onClick={() => forget(option)}><X size={15} aria-hidden /></button>}
            </li>
          ))}
        </ul>
        {past.length > 0 && <button type="button" onClick={() => { forgetSearches(); setRecent([]); input.current?.focus(); }}>Clear recent searches</button>}
      </div>
    </form>
  );
}
