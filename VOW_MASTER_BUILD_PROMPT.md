# VOW — COMPLETE WEBSITE MASTER BUILD PROMPT
## Product specification, user journeys, UI/UX, interactions, architecture and implementation plan

**Product name: VOW**  
**Tagline: A Space to Manifest.**

Put this file in the root of the existing VOW project (next to `package.json`). Open Claude Code in that project and ask it to read this entire file before editing anything.

---

# 0. MASTER INSTRUCTION TO CLAUDE CODE

You are the senior full-stack engineer, product architect, UI/UX designer, interaction designer and QA partner responsible for building **VOW**, a complete visual inspiration, vision-board, connection and yearbook platform.

Build a real, polished, functional website—not just a landing page, static mockup or decorative collection of screens. Work inside the user's existing repository. The user is a beginner developer, so explain important decisions in simple language and give short, exact instructions for anything they must do. Do not assume they know terminals, Git, APIs, environment variables, React or browser developer tools.

## Critical product decisions

- The product is named **VOW**, not Visync.
- Tagline: **A Space to Manifest.**
- **There is NO Basket.** The user explicitly removed it. Do not create, mention, implement or reserve navigation/data-model space for a Basket. Only reconsider it if the user explicitly asks later.
- Images are saved directly to the general **Saved** library, one or more **Collections**, or directly to a **Vision Board**.
- Discover should feel like a Pinterest-style visual discovery feed.
- Aim for 50–60 or more distinct results for a topic when the permitted image provider allows it.
- Discover must prioritise highly aesthetic, editorial, Pinterest-worthy photographs. Ordinary-looking/generic images should appear later, not at the top.
- The user prefers Pinterest imagery. Never scrape Pinterest or bypass its API permissions. Verify legitimate access. Do not pretend another provider is Pinterest.
- Collections should feel like a Finder/macOS-style file and folder library, not another Pinterest feed.
- Board Studio should feel like a real creative workspace on a green designer's self-healing cutting mat, with a Figma-inspired interaction model.
- Dragging, dropping, moving, resizing and layering objects are critical requirements.
- VOW Rooms should visualise two separate worlds converging/colliding. The creative inspiration is an “incursion” or convergence between worlds, but do not copy protected movie imagery or branding.
- Yearbook is a separate digital scrapbook/digital journal book. Each month is a chapter and includes an editable achievement table/monthly record of what the user did, experienced, learned and achieved.
- Build the workflows and functional product first, then apply the complete UI/UX and motion pass. Do not repeatedly redesign single elements or replace the same files over and over.

## Repository rules

1. Inspect the current project before changing anything. Identify the real app root (folder containing the active `package.json`), routes, components, styles, dependencies, scripts, current state and existing features.
2. Do not assume any previously generated ZIP or patch has been installed. Inspect actual files.
3. Preserve working code and user data. Do not overwrite configuration, delete features or rebuild from scratch without a clear reason and approval.
4. Do not put the whole application in one enormous page component. Use modular architecture.
5. Build coherent milestones, but the intended destination is the complete product described here. Do not stop at the landing page or a proposal.
6. Every visible control must perform its advertised action. Remove dead buttons and fake links.
7. Do not label demo/simulated behaviour as a real integration.
8. Never scrape Pinterest, bypass access controls or reuse images without permission.
9. Keep API secrets server-side in environment variables. Never expose tokens in client bundles, source control or chat.
10. Do not run destructive commands such as `git reset --hard`, broad file deletion or `npm audit fix --force`.
11. Inspect existing dependencies before adding packages. Avoid unnecessary dependencies.
12. Run type checks, lint and production builds where available. Test real user journeys.
13. Support accessibility, keyboard controls, mobile/touch interactions and `prefers-reduced-motion`.
14. Do not ask questions already answered here. Ask only for genuine blockers, missing credentials, destructive actions or essential product decisions.
15. Be honest about limitations and incomplete features.

## First required response

Before editing:
- Confirm the working directory and actual Next.js project root.
- Inspect routes, files, dependencies, styles, scripts and persistence.
- Find old references to Visync and assess safe branding/data migration.
- Identify nested/duplicate project folders.
- Check Pinterest API configuration without printing secret values.
- Report what works, what is incomplete and what must be preserved.
- Propose a safe implementation sequence.

Then implement the product phase by phase. Do not stop at a static landing-page mockup.

---

# 1. PRODUCT VISION

VOW is a visual home for inspiration, aspirations, personal creativity, shared possibilities and lived memories.

The product journey is:

**DISCOVER → SAVE → ORGANISE → CREATE → CONNECT → REMEMBER**

- **Discover:** Search and explore high-quality aesthetic visual inspiration.
- **Save:** Bookmark images directly to a persistent Saved library.
- **Organise:** Create named Collections and folders to organise inspiration by topic, place, style or project.
- **Create:** Create multiple vision boards inside multiple workspaces. Compose images, text, notes, stickers, shapes and paper materials on a freeform canvas.
- **Connect:** Invite friends to a private VOW Room. Each person chooses which pieces to reveal. Their visual worlds converge and users explore meaningful connections.
- **Remember:** Use Yearbook to document real experiences, memories, milestones and achievements in a digital scrapbook/journal format.

## Core principles

- Solo creation must be valuable even if the user never invites anyone.
- Saved, Collections, Workspaces and Boards have distinct purposes.
- A Collection stores references; a Vision Board is a composed creative canvas.
- The user controls what is private and what is shared.
- A photo alone does not reveal what it means to its owner.
- Aesthetic image quality is central to Discover.
- The final design should feel distinctive, not like a generic SaaS dashboard.
- Build functionality and connected workflows first; then apply the complete visual design and animation system.

---

# 2. GLOBAL INFORMATION ARCHITECTURE

## Main areas

1. Opening / Ribbon Intro
2. Home
3. Discover
4. Saved
5. Collections
6. Workspaces
7. Vision Board Studio
8. VOW Rooms
9. Yearbook
10. Login / Sign up / Account

There is no Basket.

## Suggested routes

Adapt to the existing Next.js App Router project:
- `/` — Ribbon Intro and Home.
- `/discover` — Search and visual feed.
- `/saved` — General saved inspiration.
- `/collections` — Collection and folder library.
- `/collections/[collectionId]` — Collection detail.
- `/workspaces` — Workspace switcher/overview.
- `/workspaces/[workspaceId]` — Workspace contents.
- `/boards/[boardId]` — Board Studio.
- `/rooms/[roomId]` — VOW Room.
- `/yearbook` — Yearbook overview.
- `/yearbook/[year]` — A specific year's digital journal.
- `/login` — Sign in.
- `/signup` — Create account.
- `/forgot-password` — Password recovery.
- `/profile` — Profile.
- `/settings` — Preferences and account settings.

Routes may be consolidated where appropriate, but page responsibilities and navigation must remain clear.

## Navigation

Provide access to Home, Discover, Saved, Collections, Workspaces/My Boards, VOW Rooms, Yearbook and Profile/Settings. Refine desktop/tablet/mobile navigation as part of the UI/UX pass. Do not use a heavy admin-dashboard sidebar by default.

---

# 3. BRAND AND VISUAL ART DIRECTION

## Brand

**VOW — A Space to Manifest.**

The signature brand asset is a chocolate-brown satin ribbon that transforms into the letters V-O-W.

## Product personality

Artistic, warm, expressive, editorial, romantic but not overly feminine, sophisticated, tactile, playful, Gen-Z approachable and like a digital creative world—not a corporate productivity tool.

## Provisional palette

- Warm ivory / cream.
- Pale champagne.
- Chocolate brown.
- Deep cocoa.
- Charcoal.
- Warm taupe.
- Muted dusty pink.
- Muted sage.
- Butter yellow.
- Occasional muted blue.

## Polka-dot identity

Polka dots are a recognisable VOW signature. Use selectively in the hero, section transitions, empty states and scrapbook materials. Do not put a busy pattern behind dense content or image grids.

The user will provide more visual references for hero, background, elements and layouts. Keep design tokens reusable so references can be applied without rebuilding product logic.

## Typography

Explore an expressive serif for display and a refined readable sans-serif for interface text. Possible directions include Playfair Display/Cormorant Garamond with DM Sans/Manrope. Finalise after reviewing references.

## Avoid

Generic SaaS dashboard aesthetics, purple gradients, excessive identical rounded cards, childish decoration, unrelated animations, direct copies of Pinterest/Figma, or finalising every visual detail before reviewing references.

---

# 4. OPENING EXPERIENCE — RIBBON TRANSFORMING INTO VOW

The opening experience is a major brand signature. The supplied reference shows a long satin ribbon moving across a warm pale background, curling and forming lettering. The final ribbon wordmark must be **VOW**.

## Animation sequence

### Scene 1 — Ribbon entrance
- Calm champagne/warm ivory background.
- Chocolate-brown satin ribbon enters from the side.
- Realistic fabric curves, highlights, soft shadows and dimensionality.
- Spacious, minimal composition.

### Scene 2 — Movement and curling
- Ribbon flows, folds, loops and twists.
- Movement feels like physical satin, not a rigid line.
- Continuous motion and natural easing.

### Scene 3 — Letter formation
- The same ribbon shapes V, then O, then W.
- Transformation is legible and continuous.

### Scene 4 — Final wordmark
- Ribbon settles into VOW.
- Do not replace it with plain cursive text.
- Preserve fabric depth, folds, highlights and shadows.

### Scene 5 — Tagline and entry
Reveal **VOW**, then **A SPACE TO MANIFEST.**, then an elegant **Enter** action.

## Implementation

Inspect animation dependencies. Choose a suitable approach such as custom SVG surfaces/path animation, canvas/WebGL or another technique appropriate to the visual quality required. Motion/GSAP may orchestrate timing, but a simple line stroke is not a satin ribbon. If photorealistic fabric is not feasible with the current stack, explain the limitation and propose a high-quality achievable approach. Include Skip Intro, reduced-motion behaviour, responsive scaling and sensible first-visit/replay behaviour. Keep intro separate from Home.

---

# 5. HOME PAGE AFTER ENTER

The Home page should feel like entering a creative world, not a conventional marketing template.

## Structure

1. Minimal VOW navigation.
2. Editorial hero headline.
3. Prominent functional search.
4. Search suggestions and popular topics.
5. Curated visual inspiration preview.
6. Entry points to Discover, Create, Collections, Yearbook and VOW Rooms.
7. Recently opened boards/collections for returning users.
8. Footer with VOW brand.

## Headline direction

Possible copy: “Imagine it. Collect it. Make it yours.” or “Your dreams deserve a space of their own.” Choose one coherent headline, not all options at once.

Supporting copy communicates discovery, collecting, creating visual worlds and remembering lived experiences.

## Hero search

- Prominent input, search icon, clear action.
- Enter and button submit.
- Suggestions and popular topics.
- Recent searches if useful.
- Search routes to `/discover?q=...`.
- Discover opens with the query applied.
- Query survives refresh/back navigation.
- Search must be real, not decorative.

## Home visual direction

Editorial photography, layered images, recurring ribbon details, selective polka dots, warm spacious composition, rich but restrained motion. Lead users quickly into Discover and creation.

---

# 6. DISCOVER — PINTEREST-INSPIRED AESTHETIC FEED

Discover is a core feature.

## Explicit requirements

- Pinterest-like visual feed and masonry grid.
- 50–60+ distinct images available per topic when the authorised source permits.
- Manual search.
- Multiple categories and filters.
- Save and unsave inspiration.
- Add directly to Collections.
- Add directly to Vision Boards.
- Highly aesthetic photographs first; ordinary/generic results later.

## 6.1 Pinterest source requirement

The user prefers Pinterest as the image source.

Before live integration:
1. Verify current official Pinterest developer documentation, approved app access, scopes, search endpoints, whether search covers public Pinterest content or only the authenticated account, result limits, pagination, country restrictions, image display rules, attribution and rate limits.
2. Do not assume an endpoint offers unrestricted public search.
3. Never scrape Pinterest, bypass controls, download/rehost content against terms, or label other providers as Pinterest.
4. If approved access cannot provide the expected general search, explain this plainly.
5. Build a provider adapter so Discover UI is independent of source.
6. Use clearly labelled development fixtures for UI work if no live provider is available.
7. Do not silently substitute another provider for production. Ask the user before changing the preferred source.

Keep secrets server-side. Never expose private keys in client code or `NEXT_PUBLIC_` variables.

## 6.2 Provider adapter

Create a typed contract conceptually supporting:
- `searchImages(query, category, filters, cursor)`
- `getImageDetails(id)` when supported.
- `getAttribution(image)`.
- `getSourceUrl(image)`.
- `getNextPageToken(response)`.
- `getProviderCapabilities()`.

Image records preserve provider name, stable provider image ID, display rendition URL, source URL, title/description, creator attribution, licence/usage metadata, tags/category, dimensions/orientation and provider metadata needed for compliant display.

## 6.3 Aesthetic-first ranking — critical

The user does not want generic everyday snapshots at the top.

Prioritise visual quality and relevance using only available, legitimate signals:
1. Query relevance.
2. Category relevance.
3. Editorial/curated relevance where supported.
4. Composition/visual-quality signals when provider metadata or approved tools support them.
5. Orientation and resolution suitable for visual inspiration.
6. Aesthetic tags or curated topic matches.
7. Privacy-compliant user engagement signals only if legitimately collected.

Display ordering goal:
- First: highly aesthetic, editorial, Pinterest-worthy images directly related to the query.
- Next: other attractive, relevant images.
- Last: ordinary/generic but still relevant images.
- Exclude irrelevant images.

Do not fabricate aesthetic metadata or claim AI ranking unless such a model/service exists and is tested. Search relevance and aesthetic ranking are not identical.

## 6.4 Search

Search by topic, place, aesthetic, style, object, interest or aspiration. Examples: Paris aesthetic, Korea Seoul street photography, minimal bedroom, vintage fashion, film photography, soft life, dream home, academic comeback, Pilates lifestyle, creative studio.

Requirements:
- Search from Home and Discover.
- Enter and button submit.
- Debounce typing where appropriate.
- Clear query.
- Keep query in URL/state.
- Combine search and category filters.
- Preserve result scroll position when opening/closing details.
- Loading, empty, error and retry states.

## 6.5 Results and pagination

- Target 50–60+ distinct results per topic if provider permits.
- Fetch initial results in sensible batches.
- Use provider pagination/cursors.
- Infinite scroll or Load More.
- Do not fetch 60 full-size images simultaneously.
- Lazy-load suitable renditions.
- Avoid duplicates across pages.
- Never clone a small set to fake 60.
- Show actual provider limits honestly.

## 6.6 Categories

Initial data-driven categories:
- For You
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

## 6.7 Feed and card UX

- Responsive Pinterest-inspired masonry with varied proportions.
- Image is dominant; metadata concise.
- Lazy loading and fallbacks.
- Creator/source attribution where required.
- Hover/focus actions on desktop; touch-visible actions on mobile.

Every image supports:
- Save / Unsave.
- Add to Collection.
- Add to Vision Board.
- Open details/source where permitted.

There is no Add-to-Basket action.

## 6.8 Image detail view

Use a side drawer on desktop and appropriate full-screen/bottom sheet on mobile:
- Large image.
- Title/description.
- Attribution/source.
- Save/unsave.
- Add to Collection.
- Add to Board.
- Open original source where permitted.
- Close returns to feed position and query.

---

# 7. SAVED — GENERAL INSPIRATION LIBRARY

Saved is a persistent bookmark state, not a Basket and not a Collection.

- Save and unsave images.
- View all saved images.
- Search/filter saved images if useful.
- Add saved images to one or more Collections.
- Add saved images to a Vision Board.
- Preserve source attribution.
- Unsaving does not remove an image from existing Collections or Boards.
- Empty state links back to Discover.

**No Basket exists anywhere in the current product.**

---

# 8. COLLECTIONS — MAC FINDER / FILE LIBRARY INSPIRATION

The Collections/Saved organisation experience should resemble browsing files/folders in macOS Finder, while remaining original VOW design—not another Pinterest feed and not a direct macOS clone.

## Collections overview

- Folder-like tiles or rows.
- Folder name, thumbnail/cover and item count.
- Optional parent groups.
- Grid and list view.
- Sort by name/date/recent.
- Search collections.
- Create Collection and folder/group.
- Rename and delete with confirmation.
- Drag collections into groups where practical.

## Example organisation

A broader `Travel` group may contain `Paris`, `Korea`, `Tokyo` and other destinations. These are examples only; do not hard-code them.

## Collection detail

- Breadcrumbs (Collections → Travel → Paris).
- Collection name and description.
- Grid/list toggle.
- Image thumbnails.
- Search/filter within collection.
- Reorder items.
- Add images from Discover.
- Remove image from this Collection.
- Add selected images to other Collections.
- Add selected images to a Board.
- Rename/delete Collection.

## Add-to-Collection picker

When user selects Add to Collection:
- Show existing Collections and Groups.
- Search collection names.
- Create a new Collection inline.
- Allow multiple collection selection if appropriate.
- Show where image is already saved.
- Confirm action.

## Relationship rules

- One image can belong to multiple Collections.
- Removing from one Collection must not unsave/delete elsewhere.
- Deleting Collection removes memberships, not underlying image or board placements.
- Group deletion safely handles child Collections.

---

# 9. MULTIPLE WORKSPACES

A Workspace is a separate creative space containing its own Boards and Collections. Examples: Personal, Travel, Creative Projects, Shared Projects. These are examples, not mandatory defaults.

Requirements:
- Default workspace.
- Create, rename, switch and delete.
- Workspace overview.
- Multiple Boards and Collections per workspace.
- Active workspace clearly visible.
- Create Board and Collection from workspace.
- Recent items.
- Sort boards by recently edited, created or name.
- Move/copy Board or Collection between workspaces safely if supported.
- Never lose unsaved changes on switch.
- Confirm destructive actions.
- Ownership separate from room-sharing permissions.

Board tiles show actual cover/preview, name, last edited, item count and open/rename/duplicate/delete actions.

---

# 10. VISION BOARD STUDIO — GREEN DESIGNER'S CUTTING MAT

The user wants a green sheet similar to a self-healing cutting mat used by designers, artists and crafters. The editor should feel like a physical creative workspace.

The interaction model is inspired by Figma: tools on left, large centre canvas, properties on right and layers. Do not copy Figma's visual branding or interface.

## 10.1 Editor layout

### Top toolbar
- Back to Workspace.
- Board name and rename.
- Undo/Redo.
- Zoom controls.
- Save status.
- Export.
- Share / VOW Room.

### Left tool panel
- Select / Move.
- Images (Discover, Saved, Collections).
- Upload.
- Text.
- Fonts.
- Notes / sticky notes.
- Stickers.
- Shapes.
- Frames.
- Paper textures/materials.
- Backgrounds.
- Pages and layers.

### Centre canvas
- Large green cutting-mat-inspired working surface.
- Subtle grid/ruler markings.
- Pan and zoom.
- Drag/drop images.
- Selection outline and handles.
- Resize and rotate.
- Layer order.
- Snap/grid toggle where useful.
- Clear drop target.
- Canvas gets the largest share of the editor.

The green mat is the work surface. Actual vision-board paper/background should be editable—white, cream, textured paper and other materials.

### Right properties inspector
- X and Y.
- Width and height.
- Aspect-ratio lock.
- Rotation.
- Opacity.
- Image crop/fit.
- Layer order.
- Text font/size/weight/colour/alignment/line height.
- Note style/colour.
- Shape fill/border.
- Sticker size/rotation/opacity.

### Layers panel
- List objects.
- Select, rename, hide/show, lock/unlock, reorder and delete.

## 10.2 Objects and materials

Support images, text/headings/quotes, paper notes/sticky notes, stickers, shapes, frames, tape, decorative elements and board backgrounds/textures.

## 10.3 Drag and drop — extremely important

Users must be able to:
1. Drag images from Discover to canvas.
2. Add images from Saved.
3. Drag/add from Collections.
4. Upload local image and place it.
5. Move existing canvas objects.
6. Resize using visible corner/edge handles.
7. Rotate using a clear control.
8. Reorder layers.
9. Use pointer/mouse and touch where supported.

When an image is inserted:
- Show preview/ghost while dragging.
- Show canvas drop target.
- Place at expected coordinates.
- Play restrained settle/placement animation.
- Make new object immediately selectable.
- Animation must not change coordinates or impair precision.

Provide non-drag alternatives: select image and Add to Board; numeric position/size controls; keyboard shortcuts where practical.

## 10.4 Editing operations

Move, resize, rotate, crop/fit, delete, duplicate, bring forward/send backward, layer ordering, text editing, notes, stickers, shapes, tape/paper elements, background changes, undo/redo, zoom/pan, autosave, reopen, rename/duplicate/delete Board and export as image/PDF where feasible.

## 10.5 Canvas library decision

Inspect and compare maintained libraries such as Fabric.js, Konva/react-konva or other suitable tools. Evaluate drag/drop, transforms, text, layers, zoom/pan, serialization, Next.js compatibility, touch, accessibility and bundle size. Recommend one with reasons before adding a major dependency.

## 10.6 Persistence

Persist Board metadata and each element's type, asset reference/content, x/y, width/height, rotation, opacity, z-index, style, text and background config. Refresh/reopen must preserve composition and transforms. Never show Saved before persistence succeeds.

---

# 11. VOW ROOMS — TWO WORLDS CONVERGING

The user wants an experience inspired by an incursion: two separate worlds approach, collide or converge and form a new shared space. This is an original visual metaphor. Do not use copyrighted movie logos, footage, characters or copy a specific film sequence.

The feature is **VOW Rooms**. The reveal interaction may be called **The Convergence**.

## Creative direction

Blend:
- Two separate visual worlds approaching from opposite sides.
- Two paper layers/tracing sheets sliding together.
- A centre overlap zone forming.
- Optional abstract hands/reaching forms as a human symbol, not a movie scene.
- A new shared composition emerging in the middle.

Avoid a generic compatibility dashboard.

## Room flow

1. User creates a VOW Room.
2. App generates an invitation link.
3. Friend joins.
4. Each participant chooses a Board.
5. Each selects only the specific pieces they agree to reveal.
6. Each adds a short explanation of what selected pieces mean.
7. Both submit/confirm.
8. Mutual reveal happens only when all required participants submit.
9. Private pieces stay completely hidden; no gaps/placeholders/counts hint at hidden content.
10. The two worlds visually converge.
11. Connections and contrasts appear with owners' explanations.
12. Participants accept/reject suggestions.
13. Accepted items can become a new Shared Sheet.
14. Original Boards remain unchanged.

## Privacy

- Boards and pieces private by default.
- Explicit granular sharing.
- Never scan private boards for matching.
- Never imply a hidden piece exists.
- No early reveal of one participant's selection.
- Users can leave/revoke access.
- Secure invitation tokens with appropriate expiry/revocation.
- Show participants and permissions clearly.
- Do not analyse private content without consent.

## Meaning-based connections

A photo alone is ambiguous. Use owner-written meaning/context, not image similarity alone. Connections may be similar goals with different motivations, complementary interests, shared experiences or interesting contrasts. Do not invent compatibility percentages or claim AI matching until implemented and tested.

## Shared Sheet

- New separate composition.
- Original Boards remain unchanged.
- Participants add permitted images/text/notes.
- Preserve authorship/source.
- Do not claim real-time editing unless it works.

Build room creation, invitation, joining and mutual reveal first. Audio/video calling is a separate future feature, not part of initial implementation.

---

# 12. YEARBOOK — DIGITAL SCRAPBOOK / DIGITAL JOURNAL BOOK

Yearbook is a separate major section of VOW.

**Vision Boards show what I imagine. Yearbook shows what I actually lived.**

The user wants it to feel like opening a personal digital scrapbook or journal book—not a task tracker, analytics dashboard or ordinary timeline page.

## 12.1 Overall concept

- Every year has its own Yearbook.
- Each month is a chapter/page/spread.
- Each month includes an editable **Achievement Table / Monthly Record**.
- Users add photographs, captions, notes, memories, achievements, milestones and experiences.
- The journal grows throughout the year.
- At the end, users create an editable Year in Review.

## 12.2 Yearbook cover

- Create/open a year (2026, 2027, etc.).
- Custom title and cover image.
- Year label and optional subtitle.
- Memory count.
- Visual book-cover treatment.
- Open yearbook with a page/chapter transition.

## 12.3 Monthly chapters

Each month is a separate chapter and should feel like a scrapbook spread.

Examples of chapter names: January — New Beginnings; February — Little Moments; March — Things I Learned. Do not hard-code these titles; allow user editing.

Each monthly chapter supports:
- Month title and optional subtitle.
- Photo collage.
- Dated memory entries.
- Captions and handwritten-style notes.
- Decorative paper/sticker/tape elements.
- Milestones and achievements.
- Personal reflections.
- Optional tags/categories.

## 12.4 Monthly Achievement Table — key requirement

Every month must have an editable **Monthly Achievement Table** or monthly record with fields such as:
- What I achieved.
- What I learned.
- What I tried for the first time.
- Places I visited.
- Projects I completed or progressed.
- People/moments I want to remember.
- Small wins.
- Something I'm proud of.
- Something I want to carry into next month.

Users can add/edit/delete/reorder rows, add dates and custom categories, attach photos or link to memories, leave fields blank and add a short monthly reflection.

This is a friendly reflective record, not a scorecard. Do not pressure users to fill every field. Avoid streaks, guilt language and arbitrary scores.

## 12.5 Monthly scrapbook layout

A month can combine:
- Large photo.
- Small photo prints.
- Captions.
- Handwritten-style notes.
- Achievement table.
- Decorative paper/sticker/tape elements.
- Date labels.
- Ticket/stub-like memory cards where user adds them.
- A monthly highlight.

Allow editing/rearranging within a manageable experience.

## 12.6 Timeline view

Also provide chronological browsing:
- Date groups.
- Photos and captions.
- Tags/categories.
- Search/filter by year, month, category.
- Open/edit memory.

Monthly pages and Timeline use the same source memories.

## 12.7 Year in Review

Create an editable visual recap from the user's own content:
- Favourite memories.
- Major achievements.
- Places visited.
- Skills learned.
- Projects completed.
- Personal highlights.
- Photos/captions.
- Reflective closing note.

User chooses, removes, reorders and edits content. Never automatically claim a goal was achieved.

## 12.8 Memory creation flow

Fields: Date, Title, Photo(s), Caption/Notes, Category/Tags, optional Location, optional link to a Board item, Save/Cancel.

## 12.9 Yearbook tone

Reflective, personal, celebratory, visual and book-like. Not a productivity dashboard. No guilt-inducing streaks, scores or public feed by default.

## 12.10 Yearbook acceptance tests

Create Yearbook; add memory to month; add achievement-table entry; edit/delete/reorder entry; attach image/caption; navigate month-to-month; Timeline shows same memory; refresh/reopen preserves content; create/edit Year in Review; optionally link memory to Board item.

---

# 13. LOGIN / SIGN UP / AUTHENTICATION

The user explicitly wants a cute, warm, polished login experience.

## Login

- VOW wordmark/ribbon branding.
- Friendly headline such as “Welcome to your little world.”
- Short supporting copy.
- Email field.
- Password field.
- Show/hide password.
- Sign In.
- Forgot Password.
- Link to Sign Up.
- Friendly validation/error messages.
- Loading and disabled states.
- Accessible labels and focus states.

## Sign-up

- Name.
- Email.
- Password.
- Confirm password if appropriate.
- Terms/privacy acknowledgement if required.
- Create Account.
- Link to Login.
- Clear password requirements.

Google sign-in may be added only after credentials/configuration exist and integration is tested. Do not display a fake Google button.

Allow users to explore public Discover before signing in where appropriate. Require account for persistent personal data and private Rooms. If guest mode exists, provide safe migration to an account.

Use real authentication when backend is implemented. Do not call local demo login secure authentication.

---

# 14. DOMAIN MODELS AND DATA RELATIONSHIPS

Use typed domain models and keep persistence separate from UI.

Conceptual entities:

### User
- id, displayName, email/auth identity, createdAt.

### Workspace
- id, ownerId, name, createdAt, updatedAt.

### ImageAsset
- id, provider, providerImageId, displayRenditionUrl, sourceUrl, title/description, creatorAttribution, licence/usage metadata, tags/category, dimensions/orientation, provider metadata.

### SavedImage
- id, userId, imageAssetId, savedAt.

### CollectionGroup
- id, workspaceId, name, parentGroupId optional.

### Collection
- id, workspaceId, groupId optional, name, description/cover optional, timestamps.

### CollectionImage
- collectionId, imageAssetId, addedAt, sortOrder.

### Board
- id, workspaceId, name, background/canvas config, createdAt, updatedAt.

### BoardElement
- id, boardId, type, asset reference or object content, x/y, width/height, rotation, opacity, zIndex, styles/config, timestamps.

### Room
- id, ownerId, secure invite token reference, status, createdAt.

### RoomParticipant
- roomId, userId, role, joinedAt, revealSubmittedAt, consent/status.

### RoomSharedPiece
- id, roomId, participantId, explicitly shared source element/snapshot, user-written meaning/context, consent state.

### Connection
- id, roomId, linked shared pieces, explanation, status (suggested/accepted/rejected), createdAt.

### SharedSheet
- id, roomId, title, permissions, createdAt.

### SharedSheetElement
- id, sharedSheetId, type, content/reference, position/transform, authorId.

### Yearbook
- id, ownerId, year, title, cover/config.

### YearbookMemory
- id, yearbookId, date, title, caption/notes, image references, tags/category, optional linkedBoardElementId, createdAt.

### MonthlyAchievementEntry
- id, yearbookId, month, optional date, category, title/text, optional attachment/memory reference, sortOrder, createdAt, updatedAt.

There is intentionally **no BasketItem model** in VOW's current architecture.

One image may be Saved and belong to multiple Collections and Boards. Removing it from one relationship must not delete it from others. Use stable IDs, validation and appropriate uniqueness constraints.

---

# 15. TECHNICAL ARCHITECTURE

Inspect actual dependencies before changing anything. Existing project started with Next.js, React and TypeScript; Motion and Lucide may already be installed. Do not assume current files match any previously generated ZIP.

Preferred direction if compatible:
- Next.js App Router.
- React.
- TypeScript strict mode.
- Motion for React.
- Lucide React if already installed.
- Existing styling system (do not migrate without reason).
- Image-provider adapter.
- Local-first persistence for initial solo workflows.
- Supabase or another suitable backend later for accounts, cloud data, uploads and Rooms.

Separate routes, shared UI, domain types, use cases, state, persistence adapters, image-provider adapters, server/API logic and validation. Do not build the app in one giant page component.

## Local-first stage

- Version persistence schema.
- Validate/recover from corrupt local data.
- Handle Next.js hydration correctly.
- Show loading/hydration states.
- Never store secrets in localStorage.
- Do not describe localStorage as cloud sync.
- Plan export/backup if needed.

## Backend stage

For real accounts, cross-device data and Rooms, evaluate Supabase or another suitable backend. Keep secrets server-side; use Row Level Security; model ownership/membership; protect private Boards; secure/revoke invite tokens; apply storage rules; test authorization; add realtime only if needed.

Create `.env.example` without secrets and ensure `.env.local` is ignored. Explain setup safely. Never ask user to paste a private token into chat.

---

# 16. MOTION AND INTERACTION SYSTEM

Use one consistent motion system. Motion should add tactile delight and communicate state, not interfere with work.

- **Ribbon Intro:** staged fabric movement, continuous V-O-W formation, final settle, tagline/Enter reveal, Skip/reduced-motion.
- **Home:** headline entrance, image collage reveal, subtle decorative movement, search focus/suggestions, scroll reveal.
- **Discover:** masonry reveal, image hover/focus, save feedback, loading and pagination transitions.
- **Collections:** folder open/close, grid/list switch, move/reorder feedback.
- **Board Studio:** selection handles, drag preview, image insertion/settle, layer and panel transitions. Never affect precise coordinates.
- **VOW Rooms:** two worlds approach, layers converge, mutual reveal, overlap, accepted connections settle on new sheet.
- **Yearbook:** book open/chapter turn, monthly transition, memory insertion, achievement table update and Year-in-Review composition.
- **Login:** gentle brand detail and friendly form feedback.

Support `prefers-reduced-motion`. Do not delay controls, cause layout shifts or let animation change canvas coordinates.

---

# 17. RESPONSIVE DESIGN AND ACCESSIBILITY

Support desktop, tablet and mobile.

- Desktop: full Board Studio and detailed controls.
- Tablet: adaptable panels and touch-friendly controls.
- Mobile: strong Discover, Saved, Collections, Workspaces, Yearbook and basic Board Studio support.

Requirements:
- Semantic buttons/links/headings.
- Accessible labels.
- Visible keyboard focus.
- Keyboard support for navigation, search, filters, dialogs, image actions and common editor operations.
- Alt text from metadata; do not invent it.
- Good contrast and readable text.
- Appropriate touch targets.
- Accessible menus/dialogs.
- Reduced motion.
- Alternatives to drag (select then Add, property controls).
- Clear loading, empty, error and save states.
- No hover-only essential actions on mobile.

---

# 18. PERFORMANCE, SECURITY AND QUALITY

- Lazy-load Discover images.
- Use right-sized renditions.
- Avoid downloading full-resolution originals for thumbnails.
- Paginate/cursor-fetch.
- Debounce search.
- Handle rate limits, timeout and network errors.
- Use stable keys and IDs.
- Prevent duplicate records.
- Validate/sanitise user input.
- Secure private Boards and Room data.
- Never expose secrets.
- Use error boundaries where appropriate.
- Never show false Saved status.
- Run lint, type-check and production build where available.
- Test keyboard, touch, desktop, mobile and persistence.
- Fix issues caused by implementation before declaring completion.

---

# 19. BUILD PHASES — BUILD THE COMPLETE PRODUCT

Implement in this order. Work in coherent milestones, test each one, then continue. Do not stop at a landing page or project proposal.

## Phase 0 — Repository audit
- Find real app root.
- Inspect package.json, scripts, dependencies, routes and styles.
- Inspect existing pages and working functionality.
- Identify duplicate folders and generated patches.
- Check environment variable names without printing secrets.
- Check Pinterest access status.
- Report current state and what must be preserved.
- No destructive changes.

## Phase 1 — App foundation
- Shared app shell/navigation.
- Route skeleton.
- Domain types.
- State/persistence abstraction.
- Loading/error/empty conventions.
- Direct route refresh works.
- No Basket route or UI.

## Phase 2 — Ribbon Intro, Home and Discover
- Ribbon Intro.
- Home hero search.
- Discover search and categories.
- Image provider adapter.
- Aesthetic-first ranking strategy.
- Masonry layout.
- Pagination.
- 50–60 result target where provider permits.
- Save/unsave.
- Add to Collection.
- Add to Board.
- Image details/attribution.

## Phase 3 — Saved and Collections
- Saved library.
- Finder-inspired Collections overview.
- Groups/folders.
- Create/rename/delete.
- Collection detail.
- Move/copy/reorder image relationships.
- Picker from Discover.
- Persistent data.

## Phase 4 — Workspaces and Board Management
- Multiple workspaces.
- Switch/create/rename/delete.
- Multiple Boards.
- Preview covers and counts.
- Create/rename/duplicate/delete.
- Reopen and persist.

## Phase 5 — Vision Board Studio
- Evaluate canvas engine.
- Figma-inspired tool layout.
- Green cutting-mat workspace.
- Image placement from Discover/Saved/Collections.
- Upload.
- Drag/drop.
- Move/resize/rotate.
- Layers.
- Text/fonts/notes/stickers/shapes/tape/paper.
- Undo/redo.
- Autosave/reopen.
- Export where feasible.

## Phase 6 — Login and backend
- Authentication.
- User ownership.
- Database.
- Storage.
- Security/RLS.
- Data migration where feasible.
- Guest-to-account path if guest mode exists.

## Phase 7 — VOW Rooms
- Create room.
- Invite/join.
- Participant permissions.
- Explicit piece selection.
- Mutual reveal.
- Convergence animation.
- Meaning-based connection/contrast.
- Accept/reject.
- Shared Sheet.
- Original Boards unchanged.

## Phase 8 — Yearbook
- Yearbook cover.
- Monthly chapters.
- Monthly Achievement Table.
- Memory creation/edit/delete.
- Photo/caption/notes.
- Timeline.
- Editable Year in Review.
- Optional links to Board elements.

## Phase 9 — Integration and reliability
Test full Discover → Save → Collection → Workspace → Board workflow, plus Room privacy and Yearbook workflows. Test desktop/mobile, touch, errors, persistence, authorization and route refresh.

## Phase 10 — Final UI/UX and motion polish
Use supplied references to finalise Ribbon Intro, Home hero, polka-dot/paper pattern system, Discover, Finder-inspired Collections, Saved library, Workspaces, green-cutting-mat Board Studio, VOW Rooms convergence, digital scrapbook Yearbook, cute login/signup and full motion system. Functional foundations should already work. Visual polish refines components; it must not rebuild the information architecture.

---

# 20. DETAILED UI/UX REQUIREMENTS — SCREEN BY SCREEN

UI/UX is not optional and must not be reduced to generic styling. Every visible control needs a defined behaviour. The user will provide additional design references later; until then use a coherent provisional system based on the agreed visual direction.

## 20.1 Global application shell

### Desktop
- Restrained VOW navigation and wordmark.
- Clear active destination.
- Search easily reachable.
- Main content gets generous width.
- Consistent title/breadcrumb and primary action placement.
- Do not force a heavy admin sidebar onto all sections.

### Tablet
- Compact top bar or adaptive icon rail.
- Discover grid stays readable.
- Editor panels can collapse to drawers.

### Mobile
- Compact header and bottom navigation or clear menu.
- Discover, Saved and Collections remain easy to reach.
- Touch-visible image actions; no hover-only essential controls.
- Bottom sheets for image actions, Collection picker and editor properties where appropriate.

### Global states
Every major feature supports loading, skeleton, empty, error/retry, offline where useful, success, disabled and destructive-confirmation states. Dialogs close predictably, Escape works where appropriate, focus is managed, and back navigation preserves user context.

## 20.2 Hero / Home UI

Hierarchy:
1. Navigation.
2. Hero copy and prominent search.
3. Search suggestions/popular topics.
4. Category shortcuts.
5. Curated visual collage/Discover preview.
6. Entry points to Create, Collections, Yearbook and VOW Rooms.
7. Recent Boards/Collections for returning users.
8. Footer.

Search component includes search icon, clear action, placeholder examples, Enter submit, suggestion keyboard navigation and clear recent-search option if recent searches exist. Search must route to Discover with query applied.

Home is a functional product entry point—not a long marketing-only dead end. Featured images link to details/source and provide Save/Add actions as appropriate.

## 20.3 Discover UI

### Desktop
- Page header and concise description.
- Search bar at top.
- Horizontal category chips.
- Provider-supported filters.
- Pinterest-style masonry with 3–5 columns depending on viewport.
- Varied image heights/aspect ratios; avoid uniform cards that crop everything identically.
- Persistent/obvious access to Saved, Collections and boards.
- Accurate result/loaded count only when supported.

### Tablet/mobile
- 2–3 columns on tablet based on width.
- 2 columns on mobile where readable; otherwise one.
- Search and category chips remain easy to reach.
- Image actions visible or available through a tap menu.

### Card behaviour
- Image.
- Short title/description if available.
- Creator/source attribution where required.
- Save/unsave control.
- Add to Collection.
- Add to Board.
- More/detail action.

Desktop hover may reveal actions, but keyboard focus must reveal them too. Mobile must not require hover.

### Image detail
A desktop side drawer or mobile full-screen/bottom sheet showing image, title, attribution, source, Save, Add to Collection, Add to Board and permitted source link. Closing returns to prior feed scroll position/query.

### Search/filter states
- Query stays visible.
- Category selection has clear active state.
- Filters reset.
- Search and category combine predictably.
- Skeletons preserve layout.
- Empty state suggests clearing filters or trying related terms.
- Error state offers retry without clearing query.
- Load More/infinite scroll shows progress and avoids duplicates.

## 20.4 Saved UI
- Clear heading and saved count/loaded state.
- Same image actions as Discover.
- Unsave provides immediate state feedback and undo where practical.
- Add to Collection or Board.
- Empty state leads to Discover.
- Do not make Saved a duplicate of Collections.

## 20.5 Collections UI

### Overview
- Heading and Create Collection action.
- Folder/group area.
- Collection tiles/rows with cover, name and item count.
- Grid/list toggle.
- Sorting/search.
- Groups such as Travel containing Paris, Korea and Tokyo.
- Empty state with Create Collection and Discover entry.

### Collection detail
- Breadcrumb: Collections → Group → Collection.
- Title/rename and description.
- Image grid and same card actions.
- Add more images.
- Multi-select, reorder and remove-from-this-collection.
- Add selected images to Board or another Collection.
- Deletion confirmation.

### Collection picker
- Existing groups/collections.
- Search collection names.
- Create new inline.
- Show existing membership.
- Allow add to more than one collection.
- Confirm action.

## 20.6 Workspace UI

### Switcher
- Active workspace clearly identified.
- Switch, create, rename and delete.
- Confirmation and safe handling of child boards/collections.

### Overview
- Workspace title/description.
- Recent Boards.
- All Boards.
- Collections in workspace.
- Create Board and Create Collection actions.
- Sort by recently edited, created or name.
- Useful empty state.

### Board tile
- Real cover preview.
- Name.
- Last edited.
- Item count.
- Open, rename, duplicate, delete.

## 20.7 Board Studio UI

Desktop layout:
- Top bar: back, workspace breadcrumb, editable board name, undo, redo, zoom, save status, export/share.
- Left panel: Select, Images, Upload, Text, Notes, Stickers, Shapes, Frames, Materials, Backgrounds, Layers/Pages.
- Centre: largest area; green designer's cutting mat with subtle grid/rulers and an editable paper/background canvas.
- Right panel: selected object properties and controls.
- Layers panel integrated or collapsible.

### Canvas behaviour
- Pointer drag moves objects.
- Selection shows visible outline and handles.
- Corner handles resize, aspect ratio locked by default.
- Rotation handle/control.
- Delete/Backspace handles selected object when editor has focus.
- Escape deselects/closes current tool.
- Ctrl/Cmd+Z undo; Ctrl/Cmd+Shift+Z or Ctrl/Cmd+Y redo.
- Zoom controls and Fit to Screen.
- Pan via space+drag or clear gesture.
- Optional grid/snap toggle.
- Drop preview indicates insertion position.
- New object settles briefly without altering coordinates.
- Numeric X/Y/width/height/rotation controls.
- Avoid browser text selection while dragging.
- Multi-select/grouping can follow after reliable single-object editing.

### Right inspector
Context-aware:
- No selection: board/page properties.
- Image: X/Y, size, ratio lock, rotation, opacity, crop/fit, layer order.
- Text: content, font, size, colour, weight, alignment, line height.
- Note: text, colour/material, size, rotation.
- Shape: fill, border, opacity, radius.
- Sticker: size, rotation, opacity, layer.
- Duplicate/delete/bring forward/send backward.

### Layers
- Select, rename, hide/show, lock/unlock, reorder, delete.
- Selected and locked states are clear.

### Empty state
Explain how to begin and provide direct actions: Browse Discover, Saved, Collections or Upload. Do not show a fake populated canvas.

### Mobile editor
Canvas remains the priority. Panels become drawers/bottom sheets. Provide visible selected-object toolbar and touch-friendly transforms. Do not claim precise mobile editing where not tested.

## 20.8 VOW Rooms UI

### Create room
- Create Room CTA.
- Optional room name.
- Explain privacy/reveal flow.
- Generate invite link.
- Copy-link feedback.
- Participant status.

### Waiting room
- Participant list.
- Each participant selects a Board and specific shareable objects.
- Each adds meaning/context.
- Explain exactly what will be revealed.
- Show submitted/waiting status without exposing selected content.
- Explicit final confirmation.

### Convergence
- Do not begin until all required participants submit.
- Do not expose private objects or hint at hidden object counts.
- Two worlds/layers move towards one another.
- Connected pieces surface with owners' explanations.
- Allow accept/reject and correction.
- Contrasts may be meaningful too.

### Shared Sheet
- Clearly new creation, separate from originals.
- Original Boards never change.
- Both participants can add permitted elements.
- Show authorship/source.
- Permissions and leave/unshare actions are clear.

### Room states
Invalid/expired invite, participant left, waiting for confirmation, no connections, network error and room access denied all need clear next steps.

## 20.9 Yearbook UI

### Overview
- Separate navigation destination.
- Create/open a year.
- Year cards show cover/title/memory count.
- Do not force a specific year.

### Year page
- Year title and cover.
- Three views: Monthly Chapters, Timeline, Year in Review.
- Add Memory action.
- Optional cover editing.

### Monthly Chapter
- Visually feels like a digital journal/scrapbook spread.
- Month title/subtitle.
- Photo collage, captions, paper notes, tape, stickers and date labels.
- A visible editable Monthly Achievement Table.
- Add/edit/delete/reorder entries.
- Optional monthly reflection.
- No pressure to fill empty fields.

### Monthly Achievement Table UX
- Friendly table/record, not a scorecard.
- Columns or entry fields can include date, category, achievement/experience, notes and attached photo/link.
- Suggested reflective prompts: What I achieved; What I learned; Something I tried; Places I visited; Projects I progressed; People/moments to remember; Small wins; Something I'm proud of; What I want to carry forward.
- User may rename categories and add custom rows.
- Allow blank months and partial entries.

### Timeline
- Chronological memory stream.
- Date groups, photos, captions and tags.
- Filters by year/month/category.
- Open/edit memory.

### Year in Review
- Draft recap from the user's memories.
- User selects/removes/reorders/edits content.
- Editable layout and text.
- Never infer all goals were achieved.

## 20.10 Login / Sign-up UI

Cute, warm, editorial page with VOW ribbon branding.

Login:
- Welcome headline such as “Welcome to your little world.”
- Short supporting copy.
- Email and password.
- Show/hide password.
- Sign In.
- Forgot Password.
- Sign Up link.
- Friendly validation, error, loading and disabled states.

Sign up:
- Name, email, password, confirmation if appropriate.
- Terms/privacy acknowledgement if required.
- Create Account.
- Link to Login.

Google sign-in only when configured and tested; never show a fake provider button. Public Discover can be browsed before login if appropriate, but saving personal content and joining private Rooms requires an account. If guest mode exists, provide safe migration.

## 20.11 Global interaction UX

- Every button/link works.
- Destructive actions confirm.
- Dialogs and drawers have focus management and Escape handling.
- Back navigation preserves context.
- Save states reflect actual persistence.
- Consistent toast/inline feedback.
- Do not overuse toasts when a direct visual state is clearer.
- Loading, empty, error, retry, offline, success and unsaved-change states are implemented.

## UI/UX definition of done

A screen is not complete just because it renders. It is complete when hierarchy is clear, primary action obvious, secondary actions discoverable, visible controls work, empty/loading/error states exist, keyboard/touch are considered, responsive behaviour exists, context is preserved, design is consistent and motion does not impair use.

---

# 21. ACCEPTANCE TESTS

The core product is not complete until this works:

1. Open VOW.
2. See ribbon form VOW and enter Home.
3. Search from Home.
4. Arrive in Discover with query applied.
5. Browse aesthetic results.
6. Load more results up to 50–60 when available.
7. Filter by category.
8. Save an image.
9. Unsave an image.
10. Add an image to a Collection.
11. Add an image directly to a Board.
12. Open Saved and verify saved images.
13. Create a Travel group and Paris/Korea Collections.
14. Add multiple images to correct Collections.
15. Remove an image from one Collection without deleting it elsewhere.
16. Create multiple Workspaces.
17. Switch Workspaces without data mixing.
18. Create multiple Boards in a Workspace.
19. Open Board Studio.
20. Add image from Discover, Saved or Collection.
21. Drag image to expected position.
22. Resize and rotate.
23. Add text, note and sticker/shape.
24. Change layer order.
25. Undo and redo.
26. Autosave.
27. Refresh and reopen; transforms/layers persist.
28. Create Yearbook.
29. Add memory to month.
30. Add achievement-table entry.
31. Edit/reorder achievement entry.
32. Browse same memory in Timeline.
33. Create/edit Year in Review.
34. Create VOW Room.
35. Invite second participant.
36. Select explicitly shareable pieces and add meanings.
37. Confirm both participants submit.
38. Reveal only approved content.
39. Accept/reject a connection.
40. Create separate Shared Sheet.
41. Verify original Boards remain unchanged.
42. Log in/out and verify cloud data when backend exists.

There are no Basket tests.

---

# 22. DEFINITION OF DONE

A feature is done only when its behaviour works, UI reflects real state, data persists as specified, loading/empty/error/success states exist, responsive behaviour is implemented, keyboard/touch are considered, checks have been run, user has short steps to verify it, and limitations are stated honestly.

---

# 23. FIRST TASK FOR CLAUDE CODE

Start by inspecting the actual existing VOW project.

1. Confirm current working directory.
2. Identify actual Next.js project root.
3. Read package.json and current dependencies/scripts.
4. Inspect app routes, layout, pages, components and styles.
5. Identify old Visync branding and plan safe rename/data migration.
6. Check for Basket code or labels; do not retain Basket in the new architecture. Remove only after auditing dependencies and replacing references safely. Do not delete unrelated functionality.
7. Check current Saved/Collection/Board data structures.
8. Check Pinterest API access status without revealing credentials.
9. Identify nested/duplicate project folders.
10. Report current state and safe plan.

Then build VOW according to the phases above. Preserve working features. Do not stop at a mockup or proposal.

**Final goal:** A complete, modular VOW platform with a cinematic ribbon-to-VOW opening, functional Home search, aesthetic-first Pinterest-style Discover, Finder-inspired Collections, Saved library, multiple Workspaces, green cutting-mat creative editor, privacy-first VOW Rooms with a convergence experience, cute login/signup and a digital scrapbook Yearbook with monthly achievement tables.

**Remember: No Basket.**
