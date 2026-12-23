import Form from "next/form";
import { ArrowRight } from "lucide-react";

export function LandingSearch() {
  return (
    <Form action="/discover" role="search" className="landing-search">
      <input type="search" name="q" aria-label="Search for inspiration" placeholder="Search places, aesthetics, dreams and little things..." maxLength={100} />
      <button type="submit" aria-label="Search"><ArrowRight size={20} strokeWidth={1.5} aria-hidden /></button>
    </Form>
  );
}
