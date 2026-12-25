"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { Bookmark, BookOpen, Check, ChevronDown, Compass, LayoutDashboard, Users } from "lucide-react";
import { LoginLink } from "@/components/account/login-link";
import { BrandLogo } from "@/components/brand-logo";
import { Menu } from "@/components/menu";
import { removeUnusedUploads } from "@/lib/uploads";
import { changeLibrary, useLibrary } from "@/lib/use-library";
import { switchWorkspace } from "@/lib/workspaces";

const links = [
  ["/discover", "Discover", Compass],
  ["/saved", "Saved", Bookmark],
  ["/boards", "Boards", LayoutDashboard],
  ["/rooms", "Rooms", Users],
  ["/yearbook", "Yearbook", BookOpen],
] as const;

/** Links along the top on wide screens, and along the bottom on phones. */
export function AppNav() {
  const pathname = usePathname();
  useEffect(() => void removeUnusedUploads(), []);
  const snapshot = useLibrary();
  const library = snapshot.status === "ready" ? snapshot.library : null;
  // Most people have one workspace and never need to know the word.
  const several = library !== null && library.workspaces.length > 1;
  const active = library?.workspaces.find((w) => w.id === library.activeId)?.name;
  // A single collection is part of Saved.
  const section = pathname.startsWith("/collections/") ? "/saved" : pathname;
  const current = (href: string) => (section === href || section.startsWith(`${href}/`) ? "page" : undefined);

  return (
    <header className="app-header">
      <BrandLogo />
      <nav aria-label="Main" className="main-nav">
        <ul>
          <li className="home-link"><Link href="/">Home</Link></li>
          {links.map(([href, label, Icon]) => (
            <li key={href}><Link href={href} aria-current={current(href)}><Icon size={20} strokeWidth={1.5} aria-hidden />{label}</Link></li>
          ))}
        </ul>
      </nav>
      {several && <Menu label={`Workspace: ${active}`} className="workspace-menu"
        button={<><span className="muted">Workspace</span> <span className="item-name">{active}</span> <ChevronDown size={14} aria-hidden /></>}>
        {library.workspaces.map((w) => (
          <button key={w.id} type="button" aria-current={w.id === library.activeId || undefined} onClick={() => changeLibrary((l) => switchWorkspace(l, w.id))}>
            <Check size={14} aria-hidden style={{ visibility: w.id === library.activeId ? "visible" : "hidden" }} /> {w.name}
          </button>
        ))}
        <Link href={`/workspaces/${library.activeId}`}>Open this workspace</Link>
        <Link href="/workspaces">Manage workspaces</Link>
      </Menu>}
      <LoginLink className="account-link" current={current("/account")} />
    </header>
  );
}
