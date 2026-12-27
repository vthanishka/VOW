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
- **Board editor:** drag, resize, turn and layer pictures, words, notes, shapes, paper, tape and stickers. You can turn your own photo into a sticker. You can crop photos and stickers, and remove a photo's background with one tap; both happen in the browser and nothing is thrown away. It has undo, saves by itself, and downloads a PNG or PDF.
- **Your own photos:** upload them in the board editor or Yearbook. They’re kept in your account.
- **Yearbook:** memories by month or on a timeline, and a Year in Review built from the highlights you choose
- **Accounts:** sign up and log in with email and a password. Once Firebase is connected, everything except the home page and Discover asks you to log in; until then VOW stays open and keeps everything in the browser. New people get an email to confirm their address, and anyone can delete their account and everything in it from the Account page.

- **Rooms:** make a room and a shared board opens straight away. Send the link, and up to five friends can join and make the board with you at the same time. You see their pointers and what they drag as it happens. Needs Firebase.

Boards, saved photos, uploads and Yearbooks are saved to your account, in Firestore, and appear on every device you log in on. The browser keeps a copy too, so VOW is quick and works offline; changes go to the account when the connection is back. Each account's copy is separate, so two people can share a browser. If the same thing was changed on two devices, the newest change wins. Things made before accounts did this stay in the browser, and VOW asks whether they're yours.

How it works: `lib/records.ts` cuts the library into one record per board, photo, Yearbook and so on, and holds the rules for merging. `lib/cloud.ts` does the sending and receiving. Nobody can read another person's records, which `firestore.rules` enforces.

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
5. For saving and Rooms, open **Firestore Database** and create a database in production mode. Then open its **Rules** tab, replace what's there with the contents of `firestore.rules`, and press **Publish**. These rules let only you see your own things, and only a room's members see or change its board. **Without them, nobody can load their boards after logging in.** Publish them again whenever `firestore.rules` changes.
6. For the smoothest Rooms, open **Realtime Database**, create one in locked mode, paste `database.rules.json` into its **Rules** tab and press **Publish**. Copy its address into `NEXT_PUBLIC_FIREBASE_DATABASE_URL` in `.env.local`. Without it, friends still see drags, a few steps a second and without pointers.
7. For “Continue with Google”, open **Authentication > Sign-in method**, turn on **Google**, and add your website’s address under **Settings > Authorised domains**. Then put `NEXT_PUBLIC_GOOGLE_LOGIN=1` in `.env.local` and in Vercel.
8. Restart the site.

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
- `firestore.rules`: who may read and change what
- `VOW_MASTER_BUILD_PROMPT.md`: the full plan
- `VOW_MASTER_SPEC.md`: an older plan, with the latest decisions and progress at the top
- `CLAUDE.md`: instructions for Claude Code
