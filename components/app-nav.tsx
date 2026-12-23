"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useWorkspaces } from "@/lib/use-workspaces";

const links = [
  ["/", "Home"],
  ["/discover", "Discover"],
  ["/basket", "Basket"],
  ["/saved", "Saved"],
  ["/collections", "Collections"],
  ["/boards", "Boards"],
  ["/rooms", "Rooms"],
  ["/yearbook", "Yearbook"],
] as const;

export function AppNav() {
  const pathname = usePathname();
  const snapshot = useWorkspaces();
  const active =
    snapshot.status === "ready"
      ? snapshot.state.workspaces.find((w) => w.id === snapshot.state.activeId)?.name
      : undefined;
  const current = (href: string) =>
    pathname === href || (href !== "/" && pathname.startsWith(`${href}/`)) ? "page" : undefined;

  return (
    <header className="app-header">
      <Link href="/" className="brand">Visync</Link>
      <nav aria-label="Main">
        <ul>
          {links.map(([href, label]) => (
            <li key={href}><Link href={href} aria-current={current(href)}>{label}</Link></li>
          ))}
        </ul>
      </nav>
      <Link href="/workspaces" className="workspace-link" aria-current={current("/workspaces")}>
        <span className="muted">Workspace:</span> <span className="workspace-name">{active ?? "…"}</span>
      </Link>
    </header>
  );
}
