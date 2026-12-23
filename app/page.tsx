import Link from "next/link";

const steps = [
  ["/discover", "Discover", "Find images and ideas."],
  ["/collections", "Collect", "Sort them into collections."],
  ["/boards", "Create", "Make vision boards."],
  ["/rooms", "Connect", "See where your visions overlap with a friend’s."],
  ["/yearbook", "Remember", "Look back on what you lived."],
] as const;

export default function Home() {
  return (
    <>
      <h1>Visync</h1>
      <p className="lead">A place to collect inspiration, make vision boards and share them with friends.</p>
      <p>Visync is still being built. Workspaces work today, and each of the other sections says when it’s planned.</p>
      <Link href="/workspaces" className="button primary">Open workspaces</Link>
      <ol className="steps">
        {steps.map(([href, title, text]) => (
          <li key={href}><Link href={href}><strong>{title}</strong><span>{text}</span></Link></li>
        ))}
      </ol>
    </>
  );
}
