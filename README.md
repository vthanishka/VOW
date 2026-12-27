# VOW

*A Space to Manifest.*

A place to discover images, collect them, make vision boards, connect with friends and remember your year. This is a portfolio project. It works on laptops, tablets and phones.

## Run it

You need Node.js 22.18 or newer. In this folder, run:

```bash
npm install
npm run dev
```

Then open http://localhost:3000. Press Ctrl+C in the terminal to stop.

## What works

- **Home:** the word VOW is drawn in a transform box, cut out with scissors and becomes the logo each time you open or refresh the page. Then a scrapbook desk: tap an object to open its page, move the two paper words, or type a dream and watch it being written in the journal. "Replay intro" is in the footer.
- **Discover:** 50 vision-board ideas to start from, search with related suggestions, categories, and a photo wall that keeps loading as you scroll. Open a photo to see it large with more like it underneath.
- **Saved:** every image you keep, plus collections to sort them into, with optional groups such as "Travel"
- **Workspaces and boards:** boards come in preset or custom sizes, and can be renamed, duplicated and deleted
- **Board editor:** drag, resize, turn and layer pictures, words, notes, shapes, paper, tape and stickers. You can turn your own photo into a sticker. It has undo, saves by itself, and downloads a PNG or PDF.
- **Your own photos:** upload them in the board editor or Yearbook. They stay in your browser.
- **Yearbook:** memories by month or on a timeline, and a Year in Review built from the highlights you choose
- **Accounts:** sign up and log in with email and a password. Once Firebase is connected, everything except the home page and Discover asks you to log in; until then VOW stays open. An account doesn't move your boards or photos online.

- **Rooms:** make a room and a shared board opens straight away. Send the link, and up to five friends can join and make the board with you at the same time. Needs Firebase.

Apart from your account and what you share in a Room, everything is saved in your browser only. Clearing your browser's site data deletes it, and it won't appear on another computer.

## Real photos

Without a key, Discover searches 321 starter photos that come with VOW. They are free to use (CC0), and each one's photographer and source are listed in `lib/images/starter-photos.ts`. To search Unsplash instead:

1. Make a free app at https://unsplash.com/oauth/applications and copy its **Access Key** (not the Secret Key).
2. Run `npm run connect` and paste it when asked.
3. Stop the site with Ctrl+C and run `npm run dev` again.

The key is saved in `.env.local`, which Git ignores, so it stays on your computer.

A new Unsplash app gets 50 requests an hour. When they run out, Discover shows the starter photos until the next hour. Unsplash raises the limit once it approves the app for production. A Pexels key works too, if you already have one.

## Accounts and Rooms

These use a free Firebase project:

1. Make a project at https://console.firebase.google.com.
2. Under **Authentication → Sign-in method**, turn on **Email/Password**.
3. In **Project settings → Your apps**, add a web app and copy its `firebaseConfig` block.
4. Run `npm run connect` and paste the block when asked. Never use a service account key here.
5. For Rooms, open **Firestore Database** and create a database in production mode. Then open its **Rules** tab, replace what's there with the contents of `firestore.rules`, and press **Publish**. These rules let only a room's members see or change its board. Publish them again whenever `firestore.rules` changes.
6. Restart the site.

Firebase sends the password reset emails.

With the Firebase command line, `firebase deploy --only auth,firestore --project <your project>` does steps 2 and 5 from `firebase.json`.

## Checks

```bash
npm run typecheck
npm test
npm run build
```

## Where things are

- `app/`: the pages
- `components/`: pieces of interface the pages share, with the home page in `landing/` and the intro in `intro/`
- `components/editor/`: the board editor, drawn with Konva
- `components/account/` and `components/rooms/`: the login page, and Rooms
- `components/yearbook/`: the Yearbook
- `lib/`: data types, rules and saving
- `firestore.rules`: who may read and change what in Rooms
- `VOW_MASTER_BUILD_PROMPT.md`: the full plan
- `VOW_MASTER_SPEC.md`: an older plan, with the latest decisions and progress at the top
- `CLAUDE.md`: instructions for Claude Code
