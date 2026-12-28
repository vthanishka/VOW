<div align="center">

# VOW

**A space to manifest.**

Find photos you love, make vision boards, dream together with friends live,<br>and keep a yearbook of what really happened.

[**Open VOW**](https://vow-phi.vercel.app)

![Next.js](https://img.shields.io/badge/Next.js_15-000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232a?logo=react&logoColor=61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-a61638?logo=firebase&logoColor=ffdf6b)
![Konva](https://img.shields.io/badge/Konva-4d0d20)

<img src="docs/home.jpg" alt="The VOW home page: a scrapbook desk with the words Your dreams deserve a space of their own" width="860">

</div>

## Why I made it

My dream life was in screenshots, saved posts, notes and chats with myself. It was everywhere, so it was nowhere. VOW is one place for all of it, from the first idea to the day it really happens.

## What you can do

| | |
|---|---|
| **Discover** | Search a mood, a place or an outfit, browse by category, and save what feels like you. |
| **Boards** | Start from a template or a blank page. Add photos, words, notes, stickers, tape and frames. Crop, layer, line things up, undo, and go back to older versions. |
| **Background remover** | One tap, and it runs in your browser. Your photo isn't sent anywhere for it. |
| **Rooms** | Make a board with friends at the same time. See their pointers, chat, react, leave hearts and comments. |
| **It happened!** | Mark a dream when it comes true. It gets a stamp and goes into your Yearbook. |
| **Yearbook** | Your year by month or on a timeline, plus a Year in Review you put together yourself. |
| **Keep and share** | Share a board with a link, save it as a PNG or PDF, or make it your phone wallpaper. |

<table>
  <tr>
    <td width="50%"><img src="docs/discover.jpg" alt="Discover, a wall of photos with search and categories"></td>
    <td width="50%"><img src="docs/board.jpg" alt="The board editor with a Glow up board"></td>
  </tr>
  <tr>
    <td align="center"><b>Discover</b></td>
    <td align="center"><b>Boards</b></td>
  </tr>
  <tr>
    <td><img src="docs/room.jpg" alt="Two friends on the same board, chatting live"></td>
    <td><img src="docs/yearbook.jpg" alt="The Yearbook open on December"></td>
  </tr>
  <tr>
    <td align="center"><b>Rooms, seen from both sides</b></td>
    <td align="center"><b>Yearbook</b></td>
  </tr>
</table>

## How it's built

| Part | Made with |
|---|---|
| Pages | Next.js (App Router), React, TypeScript |
| Board editor | Konva and react-konva |
| Motion | Motion, and plain CSS |
| Accounts | Firebase Authentication, with email or Google |
| Saved things | Cloud Firestore, with a copy in the browser so it stays quick |
| Live Rooms | Firebase Realtime Database for pointers and drags |
| Background remover | An ONNX model on ONNX Runtime Web, in a web worker |
| Hosting | Vercel |

A few parts I'd point you to:

- **Saving on many devices:** `lib/records.ts` cuts everything into small records and holds the rules for merging, and `lib/cloud.ts` sends and receives them. If the same thing changed on two devices, the newest change wins.
- **Privacy:** nobody can read another person's records. `firestore.rules` enforces that on the server, not just in the interface.
- **Live Rooms:** `lib/live-link.ts` and `lib/live.ts` keep two people's screens in step while they drag.

## Run it yourself

You need Node.js 22.18 or newer.

```bash
git clone https://github.com/vthanishka/visync.git
cd visync
npm install
npm run dev
```

Then open http://localhost:3000. It works without any keys: Discover uses the photos that come with VOW, and everything is kept in your browser.

<details>
<summary><b>Search Unsplash</b></summary>

<br>

1. Make a free app at https://unsplash.com/oauth/applications and copy its **Access Key** (not the Secret Key).
2. Run `npm run connect` and paste it when asked.
3. Stop the site with Ctrl+C and run `npm run dev` again.

The key is saved in `.env.local`, which Git ignores. A new Unsplash app gets 50 requests an hour. When they run out, Discover shows the starter photos until the next hour. A Pexels key works too.

</details>

<details>
<summary><b>Accounts and Rooms</b></summary>

<br>

These use a free Firebase project:

1. Make a project at https://console.firebase.google.com.
2. Under **Authentication → Sign-in method**, turn on **Email/Password**.
3. In **Project settings → Your apps**, add a web app and copy its `firebaseConfig` block.
4. Run `npm run connect` and paste the block when asked. Never use a service account key here.
5. Open **Firestore Database** and create a database in production mode. In its **Rules** tab, paste the contents of `firestore.rules` and press **Publish**. Without these rules, nobody can load their boards after logging in. Publish them again whenever the file changes.
6. For the smoothest Rooms, open **Realtime Database**, create one in locked mode, paste `database.rules.json` into its **Rules** tab and press **Publish**. Put its address in `NEXT_PUBLIC_FIREBASE_DATABASE_URL` in `.env.local`.
7. For “Continue with Google”, turn on **Google** under **Sign-in method** and add your site's address under **Settings → Authorised domains**. Then put `NEXT_PUBLIC_GOOGLE_LOGIN=1` in `.env.local` and in Vercel.
8. Restart the site.

Once Firebase is connected, everything except the home page, the privacy and terms pages and shared boards asks you to log in.

The People page is only for the owner. To use it on your own copy, change the address in `lib/site.ts` and in `firestore.rules`.

</details>

## Checks

```bash
npm run typecheck
npm test
npm run build
```

## Where things are

```
app/                    the pages
components/landing/     the home page
components/editor/      the board editor
components/rooms/       Rooms, chat, hearts and comments
components/yearbook/    the Yearbook
components/account/     login and account
lib/                    data types, rules, saving and tests
firestore.rules         who may read and change what
database.rules.json     the same, for live Rooms
```

## Still working on

VOW is live, and I'm still improving it: speed, small bugs, and phones. If something breaks or feels off, please [open an issue](https://github.com/vthanishka/visync/issues).

## Credits

- Starter photos are free to use (CC0). Each photographer and source is listed in `lib/images/starter-photos.ts`.
- The Style Script font is under the Open Font License, in `app/font-files/OFL.txt`.

Made by [Thanishka](https://github.com/vthanishka).
