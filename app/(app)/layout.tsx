import { AccountNotes } from "@/components/account/account-notes";
import { LoginRequired } from "@/components/account/login-required";
import { VisitNote } from "@/components/account/visit-note";
import { AppNav } from "@/components/app-nav";

/** The frame around every page except the landing page. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#content" className="skip-link">Skip to content</a>
      <AppNav />
      <main id="content" tabIndex={-1}><LoginRequired>{children}</LoginRequired></main>
      <AccountNotes />
      <VisitNote />
    </>
  );
}
