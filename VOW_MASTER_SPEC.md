# VOW — Master Product & Engineering Specification

**Document purpose:** This is the source of truth for understanding and building VOW. It records the product idea, agreed user journeys, functional requirements, privacy expectations, technical direction, constraints, and delivery order. It is a product specification, not permission to implement every feature in one pass.

---

## Current decisions (25 December 2026)

These answers from the project owner override anything below that disagrees. `VOW_MASTER_BUILD_PROMPT.md` is the source of truth for everything they do not cover.

- **Purpose (27 December 2026):** a public launch, shared on LinkedIn for real people to use. It began as a portfolio project.
- **Name:** the product was renamed from Visync to VOW, "A Space to Manifest". Browser data saved under the old key `visync:workspaces` is still read and must never be deleted.
- **Share links (27 December 2026):** a board can be shared by a secret link that anyone can open without an account. It shows a copy from the moment it was shared, never hidden items, layer names or photo file names. Deleting the board or the account switches the link off. There is still no public gallery and no list of shared boards.
- **Vows:** what someone types at the end of the home page is kept in their Yearbook once they're logged in, and comes back after a year.
- **First steps:** a small list for new accounts that ticks itself. It never blocks anything.
- **Google login:** shown only when `NEXT_PUBLIC_GOOGLE_LOGIN=1`, after Google is turned on in Firebase.
- **Little celebrations:** confetti and hearts live in `components/cute.tsx`, are kept for real moments, and stay still for people who prefer less motion.
- **Devices:** every page works on laptops, tablets and phones.
- **Yearbook months (25 December 2026):** an open month is a free scrapbook spread, inspired by a reel the owner shared (its artwork is not copied). Every memory can be dragged, resized and turned; photos flip to show the note; each month has its own page look; there is a pen, stickers and real little objects; the month's record lives in "My words". Older books keep everything and lay themselves out.
- **Images:** Unsplash, agreed with the owner on 26 December 2026 (Pexels has stopped giving out keys). Without a key, or when the hourly limit is used up, Discover uses the 321 starter photos and says so. Every search must show at least 10 fitting photos. Keep the provider interface so the source can change. Unsplash's rules: load photos from its own addresses, credit the photographer and Unsplash, and tell it when a photo is kept. The key stays on the server. People can also upload photos in the board editor and Yearbook; these are kept in the browser's database (IndexedDB).
- **Why not Pinterest:** in its published API description (v5.32.0), `/search/pins` covers only the connected account's pins. `/search/partner/pins` returns the top 10 pins and is a beta "not available to all apps". Its developer guidelines also say not to store information from the API.
- **Saved and collections are one section:** `/saved` shows the collections first, then every saved image. `/collections` sends people there; a single collection still opens at `/collections/[id]`. Adding an image to a collection also saves it. Saved images are shared across all workspaces. Collections and boards belong to one workspace. There is no Basket; anything in an old one moves to Saved. Collections look like smooth folders with a curved tab, in the eleven colours of the owner's picture (`lib/folders.ts`), with their photos peeking out. A new collection takes the next of five calm colours, and "Folder colour" in its menu changes it. A group is a folder with its collections' folders inside.
- **Board size:** the user picks a preset or enters a custom size. The canvas is not infinite.
- **Intro:** plays on every open or refresh of the home page, at the owner's request, but not when moving around inside the site. On a dark wine cutting mat, the word VOW is dragged out in a transform box with white handles, scissors cut round it, and the paper piece lifts. Then the lamp comes on over the desk and the word flies up to become the logo. There is no Enter button; "Skip intro" stays. (`components/intro/`)
- **Design:** see Fonts below. Colours and fonts are variables in `app/globals.css`. The logo is the word VOW in a small selection box. The owner wants every page rounded: how round is set by `--round`, `--soft`, `--window` and `--pill` in the same file. What people draw on their boards keeps its own shape.
- **Yearbook:** the shelf shows each year as a spiral notebook, with Edit cover and Delete under it. Opening one goes straight to the journal, never the book again: a wire-bound spread with month bookmarks down the side and tabs for Months, Timeline and Year in Review.
- **Wording:** a little Gen Z slang where it’s fun, such as empty pages and pop-up messages. Buttons, errors, deleting, privacy and login stay plain.
- **Storage:** the browser, except accounts and Rooms, which use Firebase (chosen by the owner, replacing Supabase). People log in with email and a password. Home and Discover are open to everyone. Keeping things needs an account once Firebase is connected; until then VOW stays open. Since 27 December 2026 boards, photos and the Yearbook are saved to the account in Firestore, with a separate copy per account in the browser (`lib/records.ts`, `lib/cloud.ts`). No Firebase Storage, as it needs a card.
- **Order:** intro, then home, then login.
- **Login page:** one sheet of paper with the girl and the form on it, not a split screen. Her whole head shows and nothing sits on top of her: no quote or decorations. `public/character/girl.webp` is the owner’s drawing, turned upright and never altered; the page shows her face and glasses from it. Her long brown hair and pastel blue clip with a yellow star (`hair-back.webp`, `hair-front.webp`) were painted for VOW to match the style of a reference picture the owner sent. Only her eyes move. No Google button, because Google sign-in isn’t set up.
- **Home:** intro, hero, a scissors cut line, "how it works", recent work (only for people who have some), an invitation to Rooms, footer. The Rooms section shows a friendship bracelet: beads slide in from both sides and spell "SAME DREAM", and the thread can be plucked (`bracelet.tsx`). Overlapping circles and a torn photo were rejected; the torn photo looked like a break-up. The footer asks "So, what's your vow?" very large, with a paper plane that flies round the words while scrolling and then carries off whatever is typed (`finale.tsx`). Those words are not saved, and the page says so. The owner rejected photo-filled letters, a transform box and scattered prints there. The owner had the section of self-building sample boards removed. The hero is a scrapbooker's desk seen from above, from a picture the owner sent as the concept: a wine cutting mat with real photographed objects. Five of them open a page (laptop: Discover, prints: Saved, scissors: Boards, coffee: Rooms, journal: Yearbook). A hand writes dreams in the journal, and writes whatever is typed in the search bar. Objects react to the mouse but never drag or resize. The owner turned down the ribbon loop that was here before, and also asked for the hero not to be crowded, boring, plain or childish. Only "Your dreams" and "their own." can be moved (the owner wanted it kept to a few words). They are cut out of paper, and show a transform box when pointed at: visitors drag, resize and stretch them, and a tap switches the paper. "Put it all back" resets them, and nothing is saved. "How it works" opens with "I dreamed it. Then I lived it." across the whole screen. Then each step fills the screen: one huge word over a full-size mat, with the photos on top. Only the verb rolls over (Find, Save, Make, Live); "it." stays. The user found the earlier headline, boxed picture and list "texty" and "plain", but likes the flow and the photo scenes, so those stay. The screen holds still while scrolling plays all four steps, and only then does the page move on; tapping a step jumps to it. On very short screens it doesn't hold, and steps change when tapped.
- **The flow:** find it (Discover), save it (Saved), make a board (Boards), live it then log it (Yearbook), with Rooms on the side. The home section plays the same four photos through those steps, and a yellow `NextStep` line on Discover, Saved and Boards points to the next one.
- **Colours and style:** grown-up and editorial, like an Awwwards site: large serif type, real photos, empty space, slow movement. One small palette on every page: white, baby blue, cherry-cola wine (`--cherry` and its darker shades) and silver. The owner rejected a different colour for every page, polka dots, pixel art and toy-like 3D objects as childish, and blue on everything as plain; don't bring them back. No creamy backgrounds. The colours live at the top of `app/globals.css`. Boards people already made keep the colours they chose.
- **Board editor:** the board gets the whole window (the site menu is hidden; the arrow leads back to Boards). The tools sit in a rounded floating bar at the bottom, like in a design app: Select and Hand, then tools whose choices open above them, then switches for layers, snapping and the grid. Names show on hover. The owner tried a stitched ribbon with charms and asked for this bar back with only small changes: dark wine, a cherry active tool, baby blue switches and VOW's own icons. Images open in a card at the side and stay open while pictures are added. Layers and details are closed until wanted. The surface under the board is the green cutting mat from the owner's brief, with soft lines.
- **One screen per section:** on a laptop, every section except Home fits the window, and long lists scroll inside their own panel. Phones and short windows scroll normally. An open room is the exception: it scrolls once there is a lot in it.
- **Fonts (27 December 2026):** the home page keeps its original Bodoni Moda, Instrument Sans and Caveat, because the owner tried the script there and wanted them back. Inside pages use Style Script for headings (the owner picked "Coquette script" from six pictures), Outfit for reading, Nanum Pen Script for handwriting. The word VOW itself stays in Bodoni Moda, because the script is hard to read in capitals. Never add letter spacing, bold or italic to the script. Rejected: Libre Caslon Condensed, DM Serif Display, Caprasimo, Sorts Mill Goudy. Boards keep the old three, so nobody's board changes. The paper cut-outs in `paper-cut.tsx` are traced for these letters.
- **Search (27 December 2026):** typing a new search leaves the category behind, and a search never shows unrelated photos underneath.
- **Room chat (27 December 2026):** up to 500 letters a message, kept with the room and deleted with it. Only members read it, and people delete only their own messages.
- **Rooms, hearts, comments and arrivals (27 December 2026):** anyone in a room can heart an item (one vote each; double-clicking a photo works too) and leave short comments on it. They're called comments because boards already have paper notes. Marks on the items' corners are never in the downloaded picture. Anyone can mark a thread as done. Leaving takes your hearts with you; your comments and messages stay. Chat has replies and six reactions. A reply only stores which message it answers, so nobody can be misquoted and deleted words really go. "Zoe is here" shows once when someone comes in, and a first visit gets a warmer welcome.
- **Rooms, live (27 December 2026):** friends' pointers, drags and reactions travel through Firebase's Realtime Database and are never saved. Nothing can be dragged off a board: its middle stops at the edge.
- **Discover:** no shape or colour filters. 321 starter photos, prettiest first. Never delete a starter photo: saves and boards point to them.
- **Home:** the menu floats and hides on the way down. The Rooms part and the ending are sheets that slide over what came before.
- **Home, hero:** the search bar and "Start Exploring" are one pill. The user removed the short paragraph too, so the pill sits straight under the headline and nothing else goes there; they have called this spot congested twice. The pill is now a crumpled-paper ticket (the user asked for it to match the desk): the search is written on it in the journal's hand, and "Start Exploring" is a blue stub that begins to tear off when pointed at.
- **Yearbook, open book:** an exception to "one screen". The pages keep a tall, real shape and never scroll inside; the window scrolls.
- **Styles:** a page's stylesheet stays loaded after you leave it, so class names must not repeat across stylesheets.
- **Rooms:** up to six people make one vision board together, live, in the normal board editor. Making a room opens its board at once; friends join with a link. The owner dropped the earlier flow of choosing 12 pieces and confirming each other; don't bring it back. Whoever has been there longest invites. The link works for everyone until it is cancelled or 7 days pass. Undo only undoes your own changes. Starting from one of your own boards copies it, so the original never changes, and anyone can save a copy of the shared board. What you added stays when you leave; when the last person leaves, the room is deleted. Members only, enforced by `firestore.rules`. No calls and no compatibility scores.
- **Rooms, first visit:** "Dream it together." over a sample board. It replaced the wall of photos that turned over, and before that three "how it works" scenes the user didn't like.
- **Boards:** `/boards` opens the board you last worked on, on the green mat. All boards are at `/boards?all`, reached with the editor's arrow, on the same green mat edge to edge.
- **Stickers, fonts and shapes (26 December 2026):** boards and the Yearbook share one set of real cut-out photo stickers (`lib/stickers.ts`), and "Make your own" turns a photo into a sticker inside the browser. Boards have more fonts and shapes, and paper and tape can change colour. These fonts are for boards only; the site's fonts stay.
- **Photo walls:** opening a photo shows it large with "More like this" underneath. Saved is a staggered wall.
- **Hero journal:** an Indian student's hand, truly gripping a wine and gold pen, writes dreams that suit them. It wears one ring only, drawn after the owner's own: a round diamond on top of the finger, a sparkly band between two gold ones, and a row of small stones beside it, all hugging the base of the finger. Several rings, bands that fan out, a diamond on the side of the finger, a plain band and a pen beside the hand were rejected. The hand is an Unsplash photo by Arkan Izz Zaydan Maulana (JLygJyPIPWY). The owner's own hand photo is reference only and must never be published.
- **Making and keeping boards (27 December 2026):** a new board starts blank or from a template (`lib/templates.ts`). "It happened!" stamps a dream on your own board (`cameTrue` on the item, never copied to other boards or Rooms) and can add it to that year's Yearbook. Older versions stay in the browser's database only (`lib/versions.ts`), about 30 a board. Copied things travel on the normal clipboard. Phone wallpapers are 1080 × 2340.
- **Workspaces:** the header only shows the switcher once there's a second workspace. Until then "Make a separate workspace" is in the small menu on the page with all boards.

These decisions also override `VOW_FULL_WEBSITE_MASTER_PROMPT.md`, a later and shorter version of this brief.

**Live accounts:** since 25 December 2026 accounts and Rooms run on the owner's own Firebase project (`vow-8e59a`, free plan, database in Mumbai). Login and Rooms were tested on the live site with made-up people, who were then deleted. Changes to `firestore.rules` must be published before the site that needs them, with `firebase deploy --only firestore --project vow-8e59a`.

**Progress (27 December 2026):** every section is built: home, Discover, Saved, Collections, Workspaces, the board editor, Yearbook, login and Rooms. The live board in Rooms was tested with three made-up people on the local emulators and on the live site (27 December 2026); they were then deleted. Unsplash was tested on the local site with the owner's key; the live site needs the key added in Vercel. A "trending" area waits until there is real search data.

---

## 1. Product overview

### Product name
**VOW**

### Core concept
VOW is a visual inspiration and personal vision platform. People discover visual references, collect and organise images, create expressive vision boards, connect selected parts of their visions with friends, and document the experiences they actually live.

The product is more than a board editor. Its core journey is:

**DISCOVER → COLLECT → CREATE → CONNECT → REMEMBER**

- **Discover:** Find images and ideas by topic, category, search and browsing.
- **Collect:** Save individual images, temporarily gather them in a basket, and organise them into named collections.
- **Create:** Compose multiple personal vision boards on a freeform canvas.
- **Connect:** Invite friends into a VOW Room and mutually reveal selected board pieces to discover meaningful connections.
- **Remember:** Use Yearbook to document a year's experiences, achievements and memories.

### Product principles
1. Personal creativity comes first. A user must get value from VOW alone.
2. Images and user-created meaning are central. Do not infer a person's aspirations from image pixels alone.
3. The user controls what is private and what is shared.
4. Collections, baskets and boards have distinct purposes and must not be conflated.
5. The product should feel like a creative space, not a project-management tool.
6. Implement real interactions. Avoid decorative buttons and fake functionality.
7. Build the workflows and reliable structure first; apply final visual styling after the user supplies references.

### Intended audience and use
People who like collecting visual inspiration, organising themes and places, making personal vision boards, collaborating creatively with friends, and looking back on their year. The initial product must support solo use; social features must not be required to use the main product.

---

## 2. Product experience and navigation

The product has a public/entry experience and an authenticated or local personal workspace.

### Proposed main navigation
- **Home:** Hero page and search entry point.
- **Discover:** Search and browse images.
- **Basket:** Temporary holding area for selected inspiration.
- **Collections:** Organised saved image groups.
- **Workspaces:** Switch between multiple personal/creative/shared workspaces.
- **Boards:** Browse and manage boards within a workspace.
- **Yearbook:** Separate yearly memory experience.
- **VOW Rooms:** Invited collaborative experience.

Some navigation links may be grouped in the UI. This list defines functional destinations, not a mandate to show every item in a crowded top bar.

### Hero page behaviour
The user wants a hero page first. It should eventually include distinctive motion, a search field and discovery entry points.

Functional requirements:
- Search input is active on the hero page.
- Submitting a query routes to Discover with the query prefilled and results loaded.
- Category/topic shortcuts route to Discover with a relevant filter applied.
- The hero may feature curated or recently saved inspiration.
- The hero should not be a dead-end marketing page.

Visual design requirements for later:
- The user likes a polka-dot background direction and Pinterest-like visual discovery.
- The user will provide reference images for the hero layout, background, visual elements and other UI details.
- Do not finalise typography, exact colours, hero illustration, pattern scale or motion choreography until those references are supplied.
- During functional development, use simple neutral scaffolding with clear hierarchy.

---

## 3. Discover

Discover is one of the most important product areas. It should behave like a visual inspiration feed, with a Pinterest-style masonry layout, search, categories, filters and image actions.

### 3.1 Search
- Search by topic, place, aesthetic, object, interest or other supported query.
- Search can begin from the hero page or within Discover.
- The query should be reflected in URL/search state so the user can refresh, share or return to results.
- Support loading, empty, error and retry states.
- Debounce typing where appropriate, but submit/Enter must work.
- Search should preserve selected filters where sensible.

Examples:
- `Paris travel aesthetic`
- `Korean street photography`
- `minimal bedroom`
- `vintage fashion`
- `flowers`
- `film photography`

### 3.2 Result volume and pagination
The user's target is **at least 50–60 images available for a topic search**, where the image source and its API limits permit it.

Implementation expectations:
- Use server/API pagination or an appropriate cursor-based result mechanism.
- Do not fetch 60 large full-resolution files all at once.
- A reasonable initial batch can be loaded first, with additional results fetched as the user scrolls or chooses Load more.
- The user should be able to reach 50–60 or more results if the provider returns them.
- Never invent results or duplicate the same small set to claim the target has been met.
- Clearly report provider limitations when a query returns fewer results.

### 3.3 Categories and filters
Initial suggested categories (editable later):
- Fashion
- Beauty
- Lifestyle
- Travel
- Interiors / Spaces
- Art & Objects
- Photography
- Movies
- Music
- Technology
- Food
- Nature
- Architecture

Category selection filters Discover results. Search and category filters should work together. Add further filters only when the image provider returns reliable metadata (for example orientation, colour, license/availability or date).

### 3.4 Feed layout and interaction
- Pinterest-inspired masonry/grid layout with varied image aspect ratios.
- Responsive columns for desktop, tablet and mobile.
- Image cards show the image, concise title/description if available, source/creator attribution where required, and useful actions.
- Avoid repeated generic card shells if a masonry layout is more appropriate.
- Lazy-load images and use sensible image sizes.
- Use stable IDs; never use array position as the only identity.

### 3.5 Image actions
Each result should support:
- **Save / Unsave:** Add or remove from the user's saved inspiration library.
- **Add to basket:** Add to the temporary Inspiration Basket.
- **Add to collection:** Choose an existing collection or create one.
- **Add to board:** Choose an existing board and add the image.
- Optional open-source action: open original source page or allowed provider destination.

These actions are different:
- Saving makes the image part of the persistent saved library.
- Basket is a temporary staging area for batch organisation.
- A collection is a named, persistent organisation of images.
- A board is a composition canvas that references images as placed objects.

One image may be saved, present in the basket, belong to one or more collections, and be placed on one or more boards at the same time. Removing it from one place must not accidentally remove it from all other places.

---

## 4. Image-source strategy and legal constraints

### User preference
The user wants Pinterest-sourced aesthetic images for Discover and has explicitly said Pinterest only. Do not silently replace this requirement with Unsplash or another source as the final production decision.

### Required engineering approach
Before coding a production image integration:
1. Inspect whether the user has an approved Pinterest developer app and credentials.
2. Confirm the exact approved API products, scopes, endpoints, rate limits, countries, fields and display/attribution requirements from current official documentation.
3. Do not assume an endpoint can search all public Pinterest content.
4. Do not scrape Pinterest pages, automate browser extraction, bypass access controls, reuse images outside permitted terms, or store Pinterest media contrary to its terms.
5. Do not claim Pinterest integration works until a real authorised request has been tested.

### Provider abstraction
Build an image-provider interface so Discover is not tightly coupled to one vendor. Suggested conceptual contract:

- `searchImages(query, filters, pagination)`
- `getImageById(id)` if the provider supports it
- `getProviderAttribution(image)`
- `getNextPageToken(result)`
- `getProviderCapabilities()`

The exact types should be designed in TypeScript after reviewing the provider.

### Development mode before API access
If approved Pinterest access is not yet available:
- Build the UI and workflows using a clearly labelled development fixture dataset.
- Fixture images must be legally suitable for local development and clearly not presented as live Pinterest results.
- Keep the provider interface ready for Pinterest.
- Do not fabricate live search counts or display fake provider attribution.
- Ask the user before adopting a temporary third-party provider for functional testing.

### Secrets and security
- API secrets must remain server-side.
- Use `.env.local` for local development and ensure it is ignored by Git.
- Use Next.js Route Handlers/server actions as appropriate.
- Never expose private secrets via `NEXT_PUBLIC_` variables.
- Never ask the user to paste tokens or secrets into ChatGPT.
- Validate and limit API parameters server-side.

---

## 5. Inspiration Basket

The Basket is a temporary gathering area, similar to a shopping cart for inspiration. It is not the saved library and not a collection.

### User journey
1. The user browses Discover.
2. They add several images to the basket.
3. They continue browsing and add more.
4. They open the basket to review everything together.
5. They select one, several or all items.
6. They can remove items, move them into a collection, create a new collection, or add them to a vision board.

### Required behaviour
- Add/remove one item.
- Add multiple items.
- Select all / clear selection.
- Remove selected items.
- Move selected items to an existing collection.
- Create a new collection from selected items.
- Add selected items to an existing board.
- Keep basket count visible and update it immediately.
- Persist locally across page refreshes in the first local-first implementation.
- A clear/remove action on the basket must not delete a saved image, collection membership or board item.
- Prevent accidental duplicate basket entries for the same provider image.
- Give clear success, empty, loading and failure states.

---

## 6. Saved inspiration library

Saved/unsaved is a persistent bookmark state.

- Saving an image adds it to Saved.
- Unsaving removes it from the Saved library.
- If the same image already belongs to a collection or a board, unsaving must not remove those independent references.
- Users should be able to view saved images and organise them later.
- A saved image can be moved/copied to a collection or board.
- Preserve provider identity and attribution.

The user may decide later whether the Saved page is a separate route or a filter/view inside Collections. Keep the data model independent of that UI decision.

---

## 7. Collections

Collections are named, persistent groups of image references. They are useful for themes, destinations, styles and interests.

### User's explicit example
A user has a broader Travel idea. Within it they may want:
- Paris
- Korea
- Tokyo
- Other destinations

Support flexible organisation:
- Standalone collections.
- Optional collection groups/folders (for example, a `Travel` group containing `Paris`, `Korea` and `Tokyo`).
- Rename, create and delete collections/groups.
- Add/remove images.
- Add the same image to more than one collection.
- Search/filter within a collection.
- Reorder items.
- Move images between collections.
- Select multiple images and add them to a board.
- Display image counts and useful metadata.

Do not hard-code Travel, Paris or Korea. They are examples, not fixed app categories.

### Collection semantics
- Deleting a collection removes the collection relationship, not the underlying provider image or any board placements.
- Removing an image from a collection does not unsave it or remove it from the basket/boards.
- Deleting a collection group must have an explicit, safe behaviour for child collections (move children out, cascade only after confirmation, or prevent deletion until handled).

---

## 8. Multiple workspaces

The user wants multiple workspaces, not one flat dashboard.

A workspace is a separate creative space that can contain boards and collections. Examples might be:
- Personal
- Creative projects
- Travel ideas
- Shared projects

These are examples, not mandatory default workspaces.

Required:
- Create, rename, switch and delete workspaces.
- At least one default workspace must exist.
- Each workspace contains its own boards and collections, unless product decisions later make selected collections global.
- The user can move/copy boards or collections between workspaces if supported safely.
- Empty states should explain how to create the first board or collection.
- Switching workspace must not lose unsaved edits.
- Show which workspace is currently active.

Keep ownership and sharing permissions separate from workspace labels.

---

## 9. Vision Board Studio

This is the core creative tool. The user wants an editor inspired by Figma's interaction model (tool panels, selection, layers, property controls), but not a replica of Figma's visual design.

### 9.1 Editor layout
A functional editor should eventually contain:
- **Left tool panel:** select/move, image, upload, text, notes, stickers, shapes, frames, pages/layers.
- **Centre canvas:** freeform workspace with pan and zoom.
- **Right properties inspector:** selected object's position, size, rotation, opacity, crop/fitting and layer controls.
- **Top bar:** board name, page controls if enabled, undo/redo, zoom, save status, export and share actions.
- **Layers panel:** visible, selectable and reorderable objects.

During early development, it is acceptable to ship a simple but functional layout before the final visual design.

### 9.2 Canvas object types
Initial object types:
- Image
- Text
- Note/sticky note
- Sticker/decorative graphic
- Shape/frame
- Optional background or texture

### 9.3 Image placement and transforms
Drag-and-drop is a **critical requirement**, not a nice-to-have.

Users must be able to:
- Drag an image from Discover, Basket or Collections onto the canvas.
- See a clear drag preview/ghost while moving it.
- Drop it at the intended location.
- Move an existing canvas object freely.
- Resize using visible selection handles.
- Rotate using a rotation handle or clear control.
- Maintain aspect ratio by default, with an option to unlock where appropriate.
- Select multiple objects if supported by the chosen canvas engine.
- Duplicate and delete.
- Change z-order (bring forward/send backward).
- Align or distribute objects if feasible.
- Crop or adjust image fitting if supported by the selected engine.

Adding an image should have a small, polished insertion/settling animation. Animation must never interfere with precise positioning or accessibility.

### 9.4 Canvas behaviour
- Pan and zoom with clear controls.
- Fit canvas / zoom to selection if supported.
- Selection outline and handles must be visible.
- Keyboard shortcuts for common actions where appropriate.
- Avoid browser text selection while dragging canvas objects.
- Provide touch-friendly controls for tablets/mobile.
- Keep object positions stable when viewport size changes.
- Do not silently clip or lose off-canvas elements.
- Decide whether the canvas is bounded or infinite and explain the trade-off before implementation.

### 9.5 Text, notes, stickers and elements
- Add and edit text/quotes.
- Change font, size, weight, alignment, colour and line spacing.
- Add editable notes/sticky notes.
- Add stickers and shapes as movable/resizable objects.
- Allow layer order changes.
- Build an extensible element model so new materials can be added later.

### 9.6 Editing history and persistence
- Undo and redo.
- Autosave with a visible save status.
- Manual save if needed.
- Reopen a board and continue editing.
- Duplicate a board.
- Rename and delete boards with confirmation.
- Export as an image/PDF later, subject to technical feasibility.
- Handle unsaved changes safely.

### 9.7 Canvas library decision
Do not choose a canvas package blindly. Inspect current dependencies and compare suitable canvas approaches (for example Fabric.js, Konva/react-konva or another well-maintained option) against:
- drag/drop,
- resize/rotate handles,
- text editing,
- layer ordering,
- zoom/pan,
- serialization/persistence,
- mobile/touch behaviour,
- Next.js compatibility,
- accessibility and bundle size.

Make a recommendation with reasons before adding a major dependency. Do not build all transforms from scratch if a reliable library fits.

---

## 10. VOW Rooms — connection and collaboration

VOW Rooms let users invite friends to explore selected parts of their visions together.

### Initial user journey
1. User creates a room.
2. User copies an invitation link or sends an invite.
3. Friend joins the room.
4. Each participant chooses which board pieces they are comfortable revealing.
5. Private items remain hidden.
6. Each participant confirms submission.
7. Reveal occurs only when all required participants have confirmed.
8. The experience surfaces potential meaningful connections or contrasts.
9. Participants accept or reject suggested connections.
10. Accepted connections can be placed on a new shared sheet/board.
11. Original boards are not modified.

### Privacy requirements
- Boards and pieces are private by default.
- Sharing must be explicit and granular.
- Do not inspect or reveal private board data.
- Do not infer sensitive personal details.
- Do not show that a private piece exists (for example, no blank placeholders/gaps that reveal a hidden item).
- Use a mutual reveal gate so participants cannot browse another person's choices one by one before committing.
- Participants can leave/revoke access.
- Clearly explain what is shared and with whom.
- Do not analyse private content for matching without the owner's explicit permission.

### Meaning-based connections
An image alone is ambiguous. A photograph of Tokyo could mean food, trains, architecture, travel, fashion or something else.

Use owner-supplied context/labels (for example, a short note about what a piece means) rather than guessing from pixels. Initially, the connection system can use user-authored tags/meanings and curated demonstration examples. Do not claim AI matching works until an actual system has been implemented and tested.

Potential connections:
- Similar aspiration, different reasons.
- Complementary interests.
- Contrasting desires that create a conversation.
- Shared experiences or themes.

Do not use compatibility percentages, arbitrary scores, or promise life outcomes.

### Shared sheet
- Creating a shared sheet must not edit the originals.
- Both participants can add text/images/notes to the shared sheet.
- Permission model should be explicit.
- Real-time concurrent editing can be a later milestone; first define a reliable shared data model and permissions.

### Rooms vs calls
The user said invite/call friends and make a separate room. Interpret the first requirement as room creation and invitation. Do not silently build or promise video/audio calling. Treat live audio/video as a future optional feature requiring a separate decision and technical/security review.

### Multi-person support
Model a room so it can support more than two participants eventually. A first demonstrable version may start with two participants, but don't hard-code the entire domain model to exactly two people without explaining why.

---

## 11. Yearbook — separate memory section

The user added a separate Yearbook concept: visualise the journey of a year and things achieved or experienced.

Yearbook is a distinct product section, not merely another vision board or a task manager.

### User journey
- Create a Yearbook for a selected year (for example, 2026 or 2027).
- Add dated moments throughout the year.
- Add photos, captions, notes, tags and optional categories.
- Record achievements, milestones, skills learned, projects completed, places visited, people met, occasions, small victories and everyday memories.
- Organise memories by month.
- Browse chronologically.
- Create an annual visual summary.

### Views
- **Monthly chapters:** scrapbook-style monthly collections.
- **Timeline:** chronological stream of memories.
- **Year in Review:** a composed visual recap that users can edit.

### Connection to vision boards
A user may optionally link a Yearbook memory to an item or theme on a vision board. For example, an aspiration to visit Paris can be linked to a real Paris travel memory later.

Do not automatically mark a goal as achieved. The user decides whether a memory fulfils or relates to an earlier vision.

### Yearbook tone
- Reflective, personal, celebratory and visually expressive.
- Not a productivity dashboard.
- No guilt-inducing streaks or performance scores.
- No promises that making a vision board or yearbook causes success.

### Delivery priority
Reserve a clear domain/module for Yearbook in the architecture. Build it after the primary Discover → Collect → Create flow and initial VOW Rooms foundation, unless the user reprioritises it.

---

## 12. Domain model — conceptual starting point

Final models should be typed and adapted to the chosen persistence layer. Do not blindly implement this sketch without reviewing relationships.

### User
- id
- displayName
- email/auth identity
- createdAt

### Workspace
- id
- ownerId
- name
- createdAt
- updatedAt

### ImageAsset
- id (provider + provider image ID or stable internal ID)
- provider
- providerImageId
- imageUrl / appropriate rendition URLs
- sourceUrl
- title/description
- creator/photographer attribution
- category/tags if available
- licence/usage metadata
- width/height/orientation
- createdAt

Avoid duplicating a full external image asset every time it is used. Reference a stable asset ID.

### SavedImage
- id
- userId
- imageAssetId
- savedAt

### BasketItem
- id
- userId or workspaceId
- imageAssetId
- addedAt

### CollectionGroup (optional folder)
- id
- workspaceId
- name
- parentGroupId if nested grouping is supported
- createdAt

### Collection
- id
- workspaceId
- groupId optional
- name
- description/cover optional
- createdAt
- updatedAt

### CollectionImage
- collectionId
- imageAssetId
- addedAt
- sortOrder

### Board
- id
- workspaceId
- name
- background/config
- dimensions or canvas config
- createdAt
- updatedAt

### BoardPage (if multi-page boards are implemented)
- id
- boardId
- name
- sortOrder

### BoardElement
- id
- boardId/pageId
- type
- asset reference or text/shape data
- x, y
- width, height
- rotation
- opacity
- zIndex
- style/config
- createdAt
- updatedAt

### Room
- id
- ownerId
- invite token (secure, revocable, expiring where appropriate)
- status
- createdAt

### RoomParticipant
- roomId
- userId
- role
- joinedAt
- revealSubmittedAt
- consent/status

### RoomSharedPiece
- roomId
- participantId
- explicit source board element reference or safe snapshot
- user-supplied meaning/labels
- visibility/consent state

### Connection
- id
- roomId
- linked shared pieces
- explanation/context
- status (suggested/accepted/rejected)
- createdAt

### SharedSheet / SharedSheetElement
- sharedSheetId
- roomId
- creator/author
- elements and positions
- permissions

### Yearbook
- id
- ownerId
- year
- title/cover/config

### YearbookMemory
- id
- yearbookId
- date
- title/caption
- photo/image reference
- tags/category
- optional linkedBoardElementId
- createdAt

Use indexes and unique constraints where appropriate. Prevent duplicate basket items and duplicate saved entries for the same user/image unless the product explicitly supports multiple instances.

---

## 13. Technical direction

### Existing project
The user started with a Next.js + React + TypeScript project. Motion and Lucide React may already be installed. Do not assume the current repository matches any previously generated ZIP; inspect the actual files.

### Preferred baseline
- Next.js App Router
- React
- TypeScript (strict mode)
- Existing Motion package if correctly installed; otherwise verify package before use
- Existing Lucide React if correctly installed
- CSS modules, global CSS or Tailwind depending on what already exists and what best suits the project; do not introduce a styling migration without reason
- Browser local persistence during the local-first prototype
- Firebase for authentication, relational data, cloud storage and collaboration if appropriate

### Architecture principles
Separate:
- route/page composition,
- reusable UI components,
- domain models,
- application/use-case logic,
- persistence adapters,
- image-provider adapters,
- validation and error handling.

Use a repository/service layer so moving from localStorage to Firebase later does not require rewriting every UI component.

### Suggested route map
Adapt to current app structure and framework conventions:
- `/` — Hero/home
- `/discover` — Search and image feed
- `/basket` — Inspiration basket
- `/saved` — Saved inspiration (or saved view)
- `/collections` — Collections and groups
- `/workspaces` — Workspace switcher/overview
- `/workspaces/[workspaceId]` — Workspace overview
- `/boards/[boardId]` — Board editor
- `/rooms/[roomId]` — VOW Room
- `/yearbook` — Yearbook overview
- `/yearbook/[year]` — Yearbook for a selected year

### Local-first implementation
The first functional prototype can use browser storage for solo workflows. Requirements:
- Version the persisted schema.
- Validate and recover gracefully from invalid/corrupt stored data.
- Show loading/hydration states correctly in Next.js.
- Avoid server/client hydration mismatches.
- Do not store secrets in localStorage.
- Do not imply localStorage is cloud sync.
- Provide export/backup strategy later if local persistence becomes important.

### Later backend
Before real authentication, Rooms, invite links and cross-device sync, define a backend. Firebase is the owner's choice. Explain auth, database, storage, security rules and realtime decisions before implementation.

---

## 14. Functional delivery order and acceptance criteria

Do work in these phases. Each phase should be demoable and tested before the next major phase.

### Phase 0 — Repository audit
Deliver:
- Actual project root identified.
- Current framework/dependencies/scripts recorded.
- Existing routes/components reviewed.
- Current state distinguished from previous ZIPs.
- Risks or duplicate folders identified.
- No code changes until the user approves the audit and plan.

### Phase 1 — Application foundation
Build:
- Shared app layout/navigation.
- Route skeletons.
- Typed domain models.
- State/persistence abstraction.
- Loading/error/empty-state conventions.
- Basic accessible interactions.

Acceptance:
- Main destinations navigate correctly.
- Refreshing a route works.
- No duplicate app shells.
- No console/type errors.
- No final visual styling assumed.

### Phase 2 — Discover
Build:
- Hero search that routes into Discover.
- Search query state.
- Category filters.
- Masonry results.
- Image-provider adapter.
- Pagination/infinite scroll.
- Target 50–60 accessible results when provider permits.
- Save/unsave action.
- Add-to-basket action.
- Add-to-collection action.
- Add-to-board action when a board exists.

Acceptance:
- Search changes results and URL/state.
- Category filters actually filter the current result set or query.
- Pagination loads distinct additional results.
- No fake repeated items to reach a count.
- Save/unsave survives refresh locally.
- Basket/collection/board actions update the correct place independently.
- Loading, empty, provider error and retry states work.
- Provider attribution and source links display where required.

### Phase 3 — Basket and Collections
Build:
- Basket with selection and bulk actions.
- Collection groups/folders and named collections.
- Create/rename/delete.
- Move/copy selected images.
- Collection detail and search/sort.
- Independent relationships between Saved, Basket, Collections and Boards.

Acceptance:
- Add multiple images to basket.
- Refresh and verify basket persistence.
- Move selected items to a collection.
- Create a collection from selected items.
- Add same image to more than one collection.
- Remove from basket without deleting from saved/collections/boards.
- Delete a collection without deleting underlying assets or board elements.
- Confirm destructive actions.

### Phase 4 — Multiple Workspaces and Board Management
Build:
- Workspace list/switcher.
- Create/rename/delete workspace.
- Workspace overview.
- Create/rename/duplicate/delete boards.
- Board cover previews and item counts.
- Board and collection ownership within workspaces.

Acceptance:
- Create at least two workspaces.
- Each has independent boards and collections.
- Switch workspaces without cross-contamination.
- Reopen existing board.
- Confirm delete operations.

### Phase 5 — Vision Board Studio
Build:
- Canvas engine selected after evaluation.
- Add image from Discover/Basket/Collection.
- Drag and drop.
- Resize, rotate, move, select, duplicate, delete.
- Layer ordering and layers panel.
- Text, notes and shapes/stickers.
- Zoom and pan.
- Undo/redo.
- Autosave and re-open.
- Optional pages if they fit the selected editor model.

Acceptance:
- Drag a new image from a source into the canvas at the intended position.
- Move existing image repeatedly with pointer and touch where supported.
- Resize and rotate using visible handles/controls.
- Change layer order.
- Add and edit text/notes.
- Undo and redo meaningful operations.
- Refresh/reopen and confirm all elements persist with their transforms.
- No loss of off-canvas items or accidental object jumps.
- No false "saved" indicator before persistence succeeds.

### Phase 6 — Authentication and cloud persistence
Build only when needed for cross-device or shared features:
- Account creation/sign-in.
- User/workspace ownership.
- Server persistence.
- Image/object storage where appropriate.
- Migration from local prototype data if possible.
- Security rules.

Acceptance:
- Data is private to the user by default.
- Users cannot read/write another user's private boards.
- Secrets remain server-side.
- RLS/authorization tests cover important resources.

### Phase 7 — VOW Rooms
Build:
- Create room.
- Invitation link with appropriate expiry/revocation.
- Join/leave room.
- Participant list.
- Explicit piece selection and meaning/context.
- Mutual reveal after all participants submit.
- Meaning-based connections and contrasts.
- Accept/reject.
- Create shared sheet without modifying original boards.
- Basic shared editing permissions.

Acceptance:
- A participant cannot inspect another participant's unrevealed selection.
- Private pieces are not exposed indirectly.
- Mutual reveal waits for all required confirmations.
- Revoked invite cannot be used.
- Accepted shared sheet remains separate from originals.
- Room data is access-controlled.
- Clearly distinguish a demo from real live collaboration.

### Phase 8 — Yearbook
Build:
- Create a yearbook for a selected year.
- Add/edit/delete dated memories.
- Photo, caption, tags and categories.
- Monthly chapters.
- Chronological timeline.
- Editable annual recap.
- Optional link from memory to a board element.

Acceptance:
- Memories appear in the correct year/month.
- Edit/delete behaves predictably.
- Timeline and monthly views show the same source memories.
- Yearbook can be revisited after refresh/relogin.
- No automatic achievement claims.

### Phase 9 — Integration and reliability
Test:
- Full Discover → Basket → Collection → Board path.
- Saved state independence.
- Multiple workspace isolation.
- Board persistence.
- Room permissions.
- Yearbook memory flow.
- Desktop/tablet/mobile behaviour.
- Keyboard/accessibility fundamentals.
- API failure and offline cases.

### Phase 10 — Final visual design
Only after the functional structure is stable and the user supplies references:
- Review all supplied reference images.
- Derive design tokens and component rules from them.
- Finalise hero composition and animation.
- Implement polka-dot backgrounds/pattern system.
- Refine Pinterest-like discovery masonry layout.
- Design workspace and collection surfaces.
- Make Board Studio feel like a creative editor inspired by Figma's interaction model.
- Implement high-quality motion and micro-interactions.
- Ensure visual design does not compromise drag precision, readability or accessibility.
- Test responsive layouts and reduced-motion preference.

---

## 15. Motion and interaction principles

The user wants rich motion and animations, but functional work is the first priority. Build interaction hooks so animation can be applied consistently later.

Future motion targets:
- Hero entrance and search interactions.
- Discover image reveal/hover and save feedback.
- Smooth masonry loading without layout jumps.
- Basket add/remove feedback.
- Drag preview and drop/settle animation.
- Canvas selection and layer transitions.
- VOW mutual reveal sequence.
- Yearbook chapter transitions and memory arrangement.

Rules:
- Motion must communicate state or add tactile delight.
- Never make critical controls slow or hard to reach.
- Do not animate image dimensions in ways that cause canvas coordinate errors.
- Support `prefers-reduced-motion`.
- Do not add motion that makes drag interactions unstable.

---

## 16. Accessibility, quality and performance

- Semantic buttons, links, headings, labels and dialogs.
- Keyboard access for navigation, filters, save actions, modal actions and editor controls where feasible.
- Visible focus states.
- Alt text for images based on available metadata; do not invent descriptions.
- Good contrast and readable text.
- Responsive layouts.
- Lazy loading and right-sized images.
- Avoid large payloads and layout shifts.
- Clear status messages for save/error actions.
- Accessible alternatives to drag where practical (select object, then use position controls).
- Test touch input on canvas.
- Avoid blocking page loads on image APIs.
- Handle API rate limits, timeout, network failure and empty results.

---

## 17. Out of scope until separately approved

Do not add these automatically:
- Video or audio calling.
- Public social feed.
- Public stranger matching.
- Compatibility percentage or score.
- AI action plans or manifestation claims.
- Paid subscriptions or monetisation.
- Automatic analysis of private boards.
- Real-time multi-cursor editing before a sound data model exists.
- Unapproved Pinterest scraping or image rehosting.
- Large analytics/notification systems.
- Unnecessary third-party SDKs.

---

## 18. First task for Claude Code

**Do not start by generating a new app. Do not replace the starter project.**

First inspect the actual local repository:

1. Print/confirm current working directory.
2. Find the real Next.js app root (active `package.json`).
3. Inspect the app tree and existing routes.
4. Read `package.json`, `app/layout.tsx`, existing page files and global styles.
5. Check whether the attempted redesign or any workspace prototype is actually installed.
6. Inspect installed packages and scripts.
7. Check Git status if configured, but do not initialise/publish anything without permission.
8. Identify any nested duplicate `visync-starter` folders.
9. Report the exact current state and recommend the smallest safe next step.

Then propose **Phase 1: Application foundation**, with the precise files to add/change and why. Wait for approval before modifying files.

Remember: the user is new to coding. Explain your findings and every terminal command in plain language. Do not overwhelm them with a long command sequence.
