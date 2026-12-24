"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { LoginLink } from "@/components/account/login-link";
import { BrandLogo } from "@/components/brand-logo";
import { removeUnusedUploads } from "@/lib/uploads";
import { useLibrary } from "@/lib/use-library";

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
  useEffect(() => void removeUnusedUploads(), []);
  const snapshot = useLibrary();
  const library = snapshot.status === "ready" ? snapshot.library : null;
  const active = library?.workspaces.find((w) => w.id === library.activeId)?.name;
  const inBasket = library?.basket.length ?? 0;
  const current = (href: string) =>
    pathname === href || (href !== "/" && pathname.startsWith(`${href}/`)) ? "page" : undefined;

  return (
    <header className="app-header">
      <BrandLogo />
      <nav aria-label="Main">
        <ul>
          {links.map(([href, label]) => (
            <li key={href}>
              <Link href={href} aria-current={current(href)}>
                {label}{href === "/basket" && inBasket > 0 && ` (${inBasket})`}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <Link href="/workspaces" className="workspace-link" aria-current={current("/workspaces")}>
        <span className="muted">Workspace:</span> <span className="item-name">{active ?? "…"}</span>
      </Link>
      <LoginLink className="account-link" current={current("/account")} />
    </header>
  );
}
