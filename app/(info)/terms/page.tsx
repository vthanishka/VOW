import type { Metadata } from "next";
import { CONTACT } from "@/lib/site";

export const metadata: Metadata = { title: "Terms", description: "The simple rules for using VOW." };

export default function Terms() {
  return (
    <>
      <h1>Terms</h1>
      <p>Last changed on 27 December 2026. By using VOW you agree to these few rules.</p>
      <h2>Yours stays yours</h2>
      <p>You own what you make and upload. VOW only stores it and shows it to you, and to the friends you share a room with.</p>
      <h2>Use it kindly</h2>
      <ul>
        <li>Only upload pictures you’re allowed to use.</li>
        <li>Don’t use VOW to hurt, harass or impersonate anyone, or for anything illegal.</li>
        <li>Don’t try to break in, overload it, or collect other people’s information.</li>
      </ul>
      <p>Accounts that break these rules can be closed.</p>
      <h2>Photos in Discover</h2>
      <p>They come from Unsplash photographers, who are credited next to their photos. Unsplash’s own licence covers how you may use them outside VOW.</p>
      <h2>No promises</h2>
      <p>VOW is a free, young project. It’s made with care, but it may change, stop for a while or lose something. Download the boards that matter most to you.</p>
      {CONTACT && <><h2>Questions</h2><p>Write to <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.</p></>}
    </>
  );
}
