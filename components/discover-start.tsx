import Link from "next/link";
import type { Between } from "@/components/masonry";
import { THEMES } from "@/lib/images/ideas";

const searchFor = (text: string) => `/discover?q=${encodeURIComponent(text)}`;

export function IdeaLinks({ ideas, label }: { ideas: string[]; label: string }) {
  return (
    <nav aria-label={label} className="idea-links">
      {ideas.map((idea) => <Link key={idea} href={searchFor(idea)}>{idea}</Link>)}
    </nav>
  );
}

/** Cards of ideas between the photos, for anyone who doesn't know what to search for. */
export const IDEA_CARDS: Between[] = THEMES.map((theme, i) => ({
  key: theme.name,
  after: 3 + i * 11,
  height: 1.25,
  content: (
    <section className="idea-card" data-look={i % 4} aria-label={`${theme.name} ideas`}>
      <h2>{theme.name}</h2>
      {theme.ideas.map((idea) => <Link key={idea.label} href={searchFor(idea.label)}>{idea.label}</Link>)}
    </section>
  ),
}));
