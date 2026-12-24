# VOW

*A Space to Manifest.*

A place to discover images, collect them, make vision boards, connect with friends and remember your year. This is a portfolio project. The home page works on any screen; the rest is designed for laptops.

## Run it

You need Node.js 22.18 or newer. In this folder, run:

```bash
npm install
npm run dev
```

Then open http://localhost:3000. Press Ctrl+C in the terminal to stop.

## What works

- **Home:** a satin ribbon that forms the word VOW each time you open or refresh the home page, then flies up to become the logo. "Replay intro" is in the footer.
- **Discover:** 50 vision-board ideas to start from, search with related suggestions, categories, shape and colour filters, and results that keep loading as you scroll
- **Saved and Basket:** shared across workspaces, with multi-select
- **Collections:** named groups of images, with optional folders such as "Travel"
- **Workspaces and boards:** boards come in preset or custom sizes, and can be renamed, duplicated and deleted
- **Board editor:** drag, resize, turn and layer pictures, words, notes, shapes and stickers. It has undo, saves by itself, and downloads a PNG.
- **Your own photos:** upload them in the board editor or Yearbook. They stay in your browser.
- **Yearbook:** memories by month or on a timeline, and a Year in Review built from the highlights you choose
- **Accounts:** sign up and log in with email and a password. Once Supabase is connected, everything past the home page asks you to log in; until then VOW stays open. An account doesn't move your boards or photos online.

Not built yet: Rooms.

Apart from your account, everything is saved in your browser only. Clearing your browser's site data deletes it, and it won't appear on another computer.

## Real photos

Without a key, Discover searches 199 starter photos that come with VOW. They are free to use (CC0), and each one's photographer and source are listed in `lib/images/starter-photos.ts`. To search millions of photos from Pexels instead:

1. Get a free key at https://www.pexels.com/api/.
2. Copy `.env.example` and name the copy `.env.local`.
3. Put your key after `PEXELS_API_KEY=` and save.
4. Stop the site with Ctrl+C and run `npm run dev` again.

Git ignores `.env.local`, so the key stays on your computer.

## Accounts

Accounts use a free Supabase project:

1. Make a project at https://supabase.com and click **Connect** to find its Project URL and publishable key.
2. Put them in `.env.local`, after `NEXT_PUBLIC_SUPABASE_URL=` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=`. Never use the secret key here.
3. In Supabase, under **Authentication → URL Configuration**, add `http://localhost:3000/**` to the redirect URLs, so links in emails open the right page.
4. Restart the site.

Supabase's built-in email service only sends to members of your Supabase team, and only a few emails an hour. For friends to sign up, either turn off **Confirm email** in the Email sign-in settings or connect your own email service. Password reset emails always need an email service.

## Checks

```bash
npm run typecheck
npm test
npm run build
```

## Where things are

- `app/`: the pages
- `components/`: pieces of interface the pages share, with the home page in `landing/` and the intro in `ribbon/`
- `components/editor/`: the board editor, drawn with Konva
- `components/account/` and `components/rooms/`: the login page, and Rooms
- `components/yearbook/`: the Yearbook
- `lib/ribbon/`: the ribbon's path and how it is drawn
- `lib/`: data types, rules and saving
- `VOW_MASTER_SPEC.md`: the full plan, with the latest decisions at the top
- `CLAUDE.md`: instructions for Claude Code
