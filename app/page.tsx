import Form from "next/form";
import Link from "next/link";
import { Search } from "lucide-react";
import { CATEGORIES } from "@/lib/images/search";

const examples = ["Paris street", "Minimal bedroom", "Film portrait", "Wild flowers"];

const steps = [
  ["/discover", "Discover", "Find images and ideas."],
  ["/collections", "Collect", "Sort them into collections."],
  ["/boards", "Create", "Make vision boards."],
  ["/rooms", "Connect", "Share with friends. Coming later."],
  ["/yearbook", "Remember", "Look back on your year. Coming later."],
] as const;

export default function Home() {
  return (
    <>
      <h1>What are you imagining?</h1>
      <p className="lead">Collect inspiration and turn it into vision boards.</p>
      <Form action="/discover" role="search" className="search-form">
        <input type="search" name="q" aria-label="Search images" placeholder="Search a place, style or thing" maxLength={100} />
        <button type="submit" className="primary"><Search size={16} aria-hidden /> Search</button>
      </Form>
      <p className="muted">Try{" "}
        {examples.map((e, i) => <span key={e}>{i > 0 && ", "}<Link href={`/discover?q=${encodeURIComponent(e)}`}>{e.toLowerCase()}</Link></span>)}
      </p>
      <nav aria-label="Categories" className="chips">
        {CATEGORIES.filter((c) => c.id).map((c) => <Link key={c.id} href={`/discover?category=${c.id}`}>{c.label}</Link>)}
      </nav>
      <ol className="steps">
        {steps.map(([href, title, text]) => (
          <li key={href}><Link href={href}><strong>{title}</strong><span>{text}</span></Link></li>
        ))}
      </ol>
    </>
  );
}
