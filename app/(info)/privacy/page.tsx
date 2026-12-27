import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy", description: "What VOW keeps, where it is, and how to delete it." };

export default function Privacy() {
  return (
    <>
      <h1>Privacy</h1>
      <p>Last changed on 27 December 2026. VOW holds things that are personal, so here is what happens to them, in plain words.</p>
      <h2>What VOW keeps</h2>
      <ul>
        <li><strong>Your account:</strong> your name, your email address, and your password in a scrambled form that nobody at VOW can read. If you log in with Google, VOW gets your name, email address and profile picture’s address from Google, and no password.</li>
        <li><strong>Your visits:</strong> when you first and last used VOW, how many times you’ve visited, and whether you log in with Google or a password.</li>
        <li><strong>What you make:</strong> your boards, saved photos, collections, vows, Yearbooks, and the pictures you upload. A vow typed on the home page waits in your browser until you log in.</li>
        <li><strong>Boards you share by link:</strong> a copy of the board as it looked when you shared it, with your name.</li>
        <li><strong>Rooms:</strong> the room’s name, who is in it, its board, hearts and comments, and its chat. While a room is open, friends in it also see your pointer and when you’re typing. That is never saved.</li>
      </ul>
      <p>A copy also stays in your browser, so VOW opens quickly and keeps working when you’re offline. Older versions of a board are kept only in the browser you made it in.</p>
      <h2>Who can see it</h2>
      <p>Only you can see your boards, photos and Yearbooks, unless you share a board. Anyone who has its link can then see it without an account, until you press “Stop sharing” there or on your Account page. Everyone in a room can see and change that room’s board, and read its chat, including people who join later. You can delete your own messages, and the whole chat is deleted when the last person leaves. VOW has no public profiles, shows no ads and doesn’t sell your information. The person who runs VOW can see a list of names, email addresses and visits. They also look after the database, and would only look inside to fix a problem or if the law requires it.</p>
      <h2>Who helps run it</h2>
      <ul>
        <li><strong>Google Firebase</strong> handles login and stores your data.</li>
        <li><strong>Vercel</strong> runs the website, and sees ordinary visit details such as your IP address.</li>
        <li><strong>Unsplash</strong> supplies the photos in Discover. Your search words go to it through VOW, without your name or email. Its photos load straight from Unsplash, which sees your IP address.</li>
      </ul>
      <p>Removing a photo’s background happens on your own device. The photo isn’t sent anywhere for that.</p>
      <h2>Deleting it</h2>
      <p>You can delete single things whenever you like. “Delete account” on your <Link href="/account">Account page</Link> removes your account and what’s saved in it. Things you added to a room stay there while your friends are still using it.</p>
      <h2>Age</h2>
      <p>If you’re under 18, ask a parent or guardian before you make an account.</p>
      {CONTACT && <><h2>Questions</h2><p>Write to <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.</p></>}
    </>
  );
}
