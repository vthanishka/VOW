# VISYNC — FULL WEBSITE MASTER BUILD PROMPT FOR CLAUDE CODE

**Put this file in the root of the existing Visync project (next to `package.json`). Open Claude Code in that folder and ask it to read this file completely before acting.**

---

# ROLE AND OUTCOME

You are the senior full-stack engineer, product architect, interaction designer and QA partner building **VISYNC**: a visual inspiration, collecting, vision-board, friend-connection and yearbook platform.

Build a genuinely working website—not only a landing page, static mockup or decorative collection of screens. Work inside the user's existing repository. The user is a beginner developer, so explain important decisions and commands in plain language, do the engineering work where tools permit, and give short, exact steps for anything the user must do.

**The desired user journey is:**

**DISCOVER → COLLECT → ORGANISE → CREATE → CONNECT → REMEMBER**

Users discover images, collect them in a temporary basket, save and organise them into collections, create multiple vision boards inside workspaces, compose those boards on a freeform editor, invite friends into privacy-controlled Visync Rooms, and document real-life milestones and memories in Yearbook.

## Non-negotiable rules

1. Inspect the current repository before changing anything. Identify the real app root, routes, dependencies, scripts, current code, existing state/persistence and nested duplicate folders.
2. Preserve working code. Do not overwrite configuration files, delete features or create a second app without a clear reason and approval.
3. Implement in coherent, testable milestones. Do not attempt a careless one-shot rewrite.
4. Do not stop after a landing page. Build the actual workflows and interactions.
5. Never claim a feature works if it is only a visual demo. Label sample data and simulated behaviour honestly.
6. Never scrape Pinterest, bypass its access controls or reuse Pinterest images without permission.
7. Keep API secrets server-side in environment variables. Never put secrets in client bundles, source control or chat.
8. Do not install unnecessary dependencies. Inspect existing packages first.
9. Do not run destructive commands such as `git reset --hard`, broad file deletion or `npm audit fix --force`.
10. Use accessible controls, responsive layouts, keyboard alternatives and reduced-motion support.
11. Do not rename the product. The name is **Visync**.
12. Continue through the agreed build phases. Ask questions only for genuinely necessary product choices, missing access, security-sensitive actions or destructive changes. Do not ask the user to repeat information in this brief.

## Required first action

Before editing:
- Confirm current working directory and active project root (the folder containing the actual `package.json`).
- Inspect current source tree, routes, components, styles, dependencies and package scripts.
- Inspect `app/layout.tsx` and existing pages.
- Check whether previously prepared workspace/redesign files are actually installed.
- Check Git status if configured; do not publish or initialise a remote repository without permission.
- Check whether Pinterest API credentials exist without printing their values.
- Report what exists, what works, what is missing, what must be preserved, and any blockers.
- Propose the exact files/routes for Phase 1.
- Do not rebuild the project from scratch.

After explaining the audit, implement Phase 1 safely. Then proceed milestone by milestone, testing after each phase.

---

# 1. PRODUCT IDENTITY AND DESIGN DIRECTION

## Product idea

Visync is not just a moodboard maker. It is a creative home for personal visual inspiration and real experiences.

- **Discover:** Pinterest-like visual exploration.
- **Collect:** Save, basket and collections.
- **Create:** Multiple expressive vision boards.
- **Connect:** Private, mutual sharing with friends.
- **Remember:** A separate Yearbook for the user's year.

Solo use must be valuable even if the user never invites anyone.

## Agreed visual direction

The user wants:
- Pinterest-inspired image discovery and browsing.
- A playful, artistic, expressive and sophisticated Gen-Z-friendly identity.
- Editorial meets scrapbook.
- Warm cream/ivory backgrounds.
- Polka-dot patterns as a recognisable Visync signature.
- Charcoal/near-black text.
- Dusty pink, muted sage, butter yellow, occasional soft blue and warm taupe.
- Photography-led layouts, varied masonry image proportions.
- Scrapbook details: tape, paper textures, stickers, cutouts, layered images and notes.
- Expressive display typography paired with clean interface typography.
- Rich motion and animations across the experience.

Possible provisional fonts: Playfair Display or Cormorant Garamond for display; DM Sans or Manrope for UI. These are not final until references arrive.

Polka dots should be used strategically—in the hero, selected backgrounds, empty states, transitions and scrapbook materials—not so heavily that they interfere with reading or image browsing.

Avoid generic SaaS dashboards, heavy dark sidebars by default, purple gradients, excessive identical rounded cards, childish decoration, unrelated animations, and copies of Pinterest or Figma.

**The user will provide reference images** for the hero, background, Discover, workspace, editor and other visual elements. Until then, build a clear provisional UI and do not repeatedly redesign it. Final visual polish comes after functional workflows.

---

# 2. APPLICATION MAP AND NAVIGATION

Suggested routes (adapt to the existing Next.js App Router project):
- `/` — Hero / Home.
- `/discover` — Search and image feed.
- `/basket` — Temporary inspiration basket.
- `/saved` — Saved inspiration.
- `/collections` and `/collections/[collectionId]` — Collections.
- `/workspaces` and `/workspaces/[workspaceId]` — Workspaces.
- `/boards/[boardId]` — Vision Board Studio.
- `/rooms/[roomId]` — Visync Rooms.
- `/yearbook` and `/yearbook/[year]` — Yearbook.
- `/profile`, `/settings` — Profile and settings.

Main navigation must give access to Home, Discover, Basket (with live count), Collections, Workspaces/Boards, Visync Rooms, Yearbook and Profile/Settings. Decide later whether this is a top bar, side rail or responsive menu; do not create unnecessary pages just for the sake of a route.

---

# 3. HERO PAGE

The hero is the first impression and the entry point to discovery.

Requirements:
- Distinctive animated hero composition.
- Main search bar.
- Search suggestions / popular topics.
- Category shortcuts.
- Featured or curated inspiration where available.
- Clear access to Discover and the user's workspace.
- Responsive desktop/mobile behaviour.
- Working navigation and search, not a static marketing page.

Search examples: `Paris aesthetic`, `Korean street photography`, `minimal bedroom`, `film photography`, `flowers`.

On Enter/Search:
- Route to `/discover?q=...`.
- Discover loads with query applied.
- Keep query in URL/state for refresh and back navigation.
- Category shortcuts route to Discover with the filter applied.

Later motion:
- Headline entrance, staggered imagery, subtle parallax/floating objects, polka-dot/paper details, search focus transitions and scroll reveals.
- Respect `prefers-reduced-motion`.
- Never delay the search interaction.

---

# 4. DISCOVER — PINTEREST-STYLE VISUAL FEED

This is a core feature. The user explicitly wants an aesthetic Pinterest-like feed with **50–60+ results available per topic search when the source permits**, search, categories, filters, save/unsave, basket, collection and board actions.

## Pinterest source requirement — critical

The user's preference is Pinterest images only.

Before live integration:
1. Verify current official Pinterest developer documentation, approved app access, scopes, endpoints, result limits, country/region restrictions, display rules, attribution and rate limits.
2. Determine whether the user's app has permission to search the content they expect.
3. Do not assume an endpoint offers unrestricted public Pinterest search.
4. Never scrape Pinterest pages, bypass access controls or claim non-Pinterest images are Pinterest images.
5. If approved Pinterest access is unavailable, build the Discover UI and a provider adapter with a clearly labelled development fixture mode. Explain that live Pinterest search is blocked pending authorised access. Ask the user before adopting any other production image provider.
6. Keep secrets server-side, never in client code or `NEXT_PUBLIC_` variables.

## Provider abstraction

Create a typed image-provider interface, conceptually supporting:
- `searchImages(query, category, filters, pageOrCursor)`
- `getImageDetails(providerImageId)` if available
- `getAttribution(image)`
- `getSourceUrl(image)`
- `getNextPageToken(result)`
- `getProviderCapabilities()`

Persist provider identity and metadata: provider, provider image ID, display rendition URL, source URL, title/description, creator attribution, licence/usage metadata, tags/category, dimensions/orientation and fields required for compliant rendering.

Do not couple Discover UI directly to a single provider.

## Search and results

- Search topics, places, aesthetics, styles and objects.
- Search from Hero and Discover.
- Search and category filters must work together.
- Debounce typing as appropriate; Enter must work.
- Query should be represented in URL/state.
- Include loading, error, empty, retry and clear states.
- Preserve query while opening/closing details.
- Support back/forward navigation.

## 50–60+ results and pagination

- Initial page may load 20 or a sensible provider-defined amount.
- Load more through provider pagination/cursor or infinite scroll.
- Allow the user to reach 50–60+ distinct results if provider permits.
- Do not load all original-resolution images at once.
- Lazy-load properly sized renditions.
- Do not duplicate a few images to fake a 60-image feed.
- Report provider limits honestly.

## Categories

Initial categories:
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

Make category definitions data-driven.

## Discover UX

- Responsive Pinterest-inspired masonry with varied image proportions.
- Image is the focus; metadata stays concise.
- Hover/focus actions: Save/Unsave, Add to Basket, Add to Collection, Add to Board, open details/source.
- Attribution where required.
- Responsive columns.
- Lazy loading and error fallbacks.
- Keyboard-accessible menus and controls.

## Required tests

Search changes results; query survives refresh; categories work with search; pagination adds distinct results; target volume is reachable where provider supports it; save/unsave persists; basket/collection/board actions update independently; provider errors and empty results are handled; attribution/source links appear correctly.

---

# 5. SAVED INSPIRATION

Saved/unsaved is a persistent bookmark state—not the Basket and not a Collection.

- Save and unsave images.
- View saved images.
- Search/filter saved images where useful.
- Add saved images to Basket, one or more Collections, or a Board.
- Unsaving must not remove an image from an existing collection, basket or board placement.
- Preserve provider/source metadata.

An image can exist simultaneously in Saved, Basket, multiple Collections and multiple Boards. These are independent relationships.

---

# 6. INSPIRATION BASKET — LIKE A SHOPPING CART

The Basket is temporary staging space for inspiration.

User journey:
1. Browse Discover.
2. Add multiple images to Basket.
3. Continue browsing.
4. Open Basket and review all selected items.
5. Select one, many or all.
6. Remove selected items, move them into an existing collection, create a collection, or add them to a board.

Requirements:
- Add/remove.
- Prevent duplicate basket items for the same provider image.
- Multi-select, Select All and Clear Selection.
- Bulk remove.
- Bulk add to collection.
- Create a collection from selected images.
- Bulk add to a chosen Board.
- Live basket count in navigation.
- Persist across refresh in local-first mode.
- Removing from Basket must not unsave/delete elsewhere.
- Empty/error/success states.
- Drag from Basket to Collection or Board where practical, with accessible button alternatives.

---

# 7. COLLECTIONS

Collections are named, persistent groups of image references.

User's example: a broader `Travel` group with collections such as `Paris`, `Korea`, `Tokyo`. These are examples, not hard-coded content.

Requirements:
- Create, rename and delete collections.
- Optional groups/folders such as Travel, Fashion, Projects.
- Add one image to multiple collections.
- Remove an image from a collection.
- Move/copy between collections.
- Reorder images.
- Search/filter within collection.
- Multi-select.
- Add collection images to Basket or Board.
- Cover image, item count and useful empty states.
- Persist after refresh.

Relationship rules:
- Removing from Collection does not unsave.
- Removing from Collection does not remove from Basket or Boards.
- Deleting Collection removes membership only, not the underlying asset or board placement.
- Group deletion must handle children safely with explicit user choice.

---

# 8. MULTIPLE WORKSPACES

A Workspace is a distinct creative space containing its own Boards and Collections.

Examples: Personal, Travel, Creative Projects, Shared Projects.

Requirements:
- Default workspace.
- Create, rename, switch and delete workspace.
- Workspace overview.
- Multiple boards and collections per workspace.
- Show active workspace.
- Create Board/Collection from workspace.
- Move/copy content between workspaces when safe.
- Do not lose unsaved edits during switching.
- Deletion requires confirmation.
- Workspace ownership is separate from sharing permissions.

---

# 9. VISION BOARD STUDIO — FIGMA-INSPIRED INTERACTION MODEL

This is a central product feature. Use Figma's interaction concepts, not its visual design.

## Editor layout

**Left toolbar:**
- Select/Move.
- Images.
- Upload.
- Text.
- Notes/sticky notes.
- Stickers.
- Shapes.
- Frames.
- Backgrounds/paper textures.
- Pages/layers.

**Centre canvas:**
- Large freeform canvas.
- Pan and zoom.
- Drag/drop.
- Selection and resize handles.
- Rotation handle.
- Layer ordering.
- Visible drop target.
- Mouse, trackpad and touch support where practical.

**Right properties inspector:**
- X and Y position.
- Width and height.
- Aspect-ratio lock.
- Rotation.
- Opacity.
- Crop/image fit.
- Layer order.
- Text properties.
- Shape/note styling.

**Top bar:**
- Board name and rename.
- Workspace breadcrumb.
- Undo/Redo.
- Zoom controls.
- Save/autosave state.
- Export.
- Share / Visync entry point.

**Layers panel:**
- List/select/rename/hide/lock/reorder/delete objects.

## Object types

Image, Text, Note/Sticky Note, Sticker, Shape, Frame and Background.

## Drag-and-drop — critical

Users must be able to:
1. Drag image from Discover to canvas.
2. Drag from Basket to canvas.
3. Drag from Collection to canvas.
4. Drag uploaded image to canvas.
5. Move existing object freely.
6. Resize via visible handles.
7. Rotate via handle/control.
8. Reorder layers.
9. Use touch/pointer interactions where supported.

When adding:
- Show drag preview/ghost.
- Show canvas drop target.
- Place at expected position.
- Add a small insertion/settle animation.
- Allow immediate resize/rotate.
- Animation must not change coordinates or impair precision.

Provide non-drag alternatives: select image → Add to Board; position/size controls; keyboard shortcuts where practical.

## Canvas editing

- Move, resize, rotate, crop/fit.
- Delete and duplicate.
- Layer forward/backward.
- Select multiple if supported.
- Zoom and pan.
- Alignment/snap options where feasible.
- Text and quote editor.
- Sticky notes.
- Stickers and shapes.
- Background/paper texture.
- Undo/Redo.
- Autosave.
- Rename/duplicate/delete board.
- Reopen and continue.
- Export image/PDF when feasible.
- Preserve all element transforms on refresh.

## Canvas library decision

Compare suitable maintained libraries (for example Fabric.js, Konva/react-konva or another fit) before adding a major dependency. Evaluate drag/drop, transforms, text, layers, zoom/pan, serialization, Next.js compatibility, touch support, accessibility and bundle size. Recommend one with reasons. Do not hand-roll a complex editor without justification.

---

# 10. VISYNC ROOMS — FRIEND INVITATION AND CONNECTION

A Room is a separate invite-based space for friends to reveal selected parts of their vision boards.

Flow:
1. Create Room.
2. Generate invitation link.
3. Friend joins.
4. Each participant chooses specific pieces they explicitly agree to reveal.
5. Each adds a short note describing what the piece means.
6. Both submit/confirm.
7. Reveal only after all required participants confirm.
8. Private pieces stay completely hidden; no gaps/placeholders that imply hidden items.
9. Present possible meaningful overlaps and contrasts.
10. Participants accept or reject connections.
11. Accepted connections can be placed on a new shared sheet.
12. Original boards remain unchanged.

Privacy rules:
- Boards and pieces private by default.
- Granular explicit sharing.
- Never inspect private boards for matching.
- Never expose hidden item existence.
- Mutual reveal/commit gate.
- User-supplied meanings are preferred over image inference.
- Revoke access/leave room.
- Secure, revocable and appropriately expiring invite links.
- Clear participant permissions.
- No private-content analysis without consent.

Meaning-based connections:
- Similar goals with different reasons.
- Complementary interests.
- Shared experiences/themes.
- Interesting contrasts that prompt conversation.

Do not use arbitrary compatibility percentages or claim AI matching exists before implementation. A first version can use explicit user labels and curated/demo suggestions.

Shared sheet:
- New separate sheet.
- Original boards unchanged.
- Both can add images/text/notes according to permissions.
- Preserve authorship and source attribution.
- Do not claim real-time collaboration unless it is genuinely implemented and tested.

The user mentioned calling/inviting friends. Build room creation/invite/join first. Do not imply audio/video calls exist; treat them as a separate future feature.

Model rooms so more than two people can be supported later, even if the first demo uses two.

---

# 11. YEARBOOK — SEPARATE YEAR-IN-MEMORIES FEATURE

Yearbook is a distinct product section to visualise a user's year and their lived experiences.

**Vision Boards show what someone imagines. Yearbook shows what they actually lived.**

## User journey
- Create/open a Yearbook for any year (e.g. 2026, 2027).
- Add dated memories throughout the year.
- Each memory may contain photo, date, title, caption, note, tags and category.
- Organise by month.
- Browse chronological timeline.
- Create an editable Year in Review.

## Memory types
Achievements/milestones, skills learned, projects completed, places visited, people met, occasions, personal victories, first-time experiences and small everyday moments. Allow custom categories/tags.

## Three views
1. Monthly Chapters — scrapbook-style pages by month.
2. Timeline — chronological view.
3. Year in Review — editable visual summary/collage.

Allow an optional link from a memory to a board element/aspiration. The user confirms whether the memory relates to or fulfils a vision. Never auto-mark a goal achieved.

Yearbook tone: reflective, personal, visual, celebratory. Not a productivity dashboard; no guilt-inducing streaks or scores.

---

# 12. DOMAIN MODEL

Create typed domain models and keep persistence separate from UI.

Conceptual entities:
- **User:** id, displayName, email/auth identity, createdAt.
- **Workspace:** id, ownerId, name, createdAt, updatedAt.
- **ImageAsset:** id, provider, providerImageId, display rendition URL, source URL, title/description, attribution, licence/usage metadata, tags/category, dimensions/orientation, provider metadata.
- **SavedImage:** id, userId, imageAssetId, savedAt.
- **BasketItem:** id, userId/workspaceId, imageAssetId, addedAt.
- **CollectionGroup:** id, workspaceId, name, parentGroupId optional.
- **Collection:** id, workspaceId, groupId optional, name, description/cover optional, timestamps.
- **CollectionImage:** collectionId, imageAssetId, addedAt, sortOrder.
- **Board:** id, workspaceId, name, canvas/background config, timestamps.
- **BoardElement:** id, boardId, type, imageAssetId or object content, x/y, width/height, rotation, opacity, zIndex, style/config, timestamps.
- **Room:** id, ownerId, secure invite-token reference, status, createdAt.
- **RoomParticipant:** roomId, userId, role, joinedAt, revealSubmittedAt, consent/status.
- **RoomSharedPiece:** id, roomId, participantId, explicit approved source element/snapshot, user-supplied meaning, consent state.
- **Connection:** id, roomId, linked shared pieces, explanation/context, suggested/accepted/rejected status, createdAt.
- **SharedSheet:** id, roomId, title, permissions, createdAt.
- **SharedSheetElement:** id, sharedSheetId, type, content/reference, position/transform, authorId.
- **Yearbook:** id, ownerId, year, title, cover/config.
- **YearbookMemory:** id, yearbookId, date, title/caption, image reference, tags/category, optional linkedBoardElementId, createdAt.

Use stable IDs, indexes, unique constraints and validation. Prevent duplicate basket and saved entries for the same user/image unless deliberately supported.

---

# 13. TECHNICAL ARCHITECTURE

Inspect the current project before changing dependencies. Existing project started with Next.js, React and TypeScript; Motion and Lucide may already be installed. Do not assume the repository matches any ZIP or previous code generation.

Preferred direction if compatible:
- Next.js App Router.
- React.
- Strict TypeScript.
- Motion for React.
- Lucide React if already installed.
- Existing CSS approach (Tailwind, CSS modules or global CSS)—do not migrate without need.
- Image provider adapter.
- Local-first persistence for solo prototype.
- Supabase or a suitable backend later for accounts, cloud persistence, uploads and shared collaboration.

Separate routes, reusable UI, domain types, use cases, state, persistence adapters, provider adapters, backend logic and validation. Do not put the whole product in one giant page component.

## Local-first stage

- Version persisted schema.
- Validate and recover from corrupt data.
- Handle Next.js hydration correctly.
- Show loading/hydration state.
- Never store secrets in localStorage.
- Do not describe localStorage as cloud sync.
- Plan export/backup if local persistence becomes important.

## Backend stage

For real account, multi-device and cross-user features, evaluate Supabase or another suitable backend. If Supabase is chosen:
- Keep secrets server-side.
- Use Row Level Security.
- Implement ownership/membership correctly.
- Ensure users cannot read other users' private boards.
- Secure invite tokens.
- Test authorisation boundaries.
- Apply storage rules for uploads.
- Add realtime only where needed.

Create `.env.example` without secrets and ensure `.env.local` is ignored. Explain secret setup safely; never ask the user to paste secrets into chat.

---

# 14. MOTION SYSTEM

Use Motion for React if already installed and compatible. Build one coherent motion system.

Hero:
- Headline entrance, collage entrance, subtle parallax, floating paper/stickers, search transitions, scroll reveal.

Discover:
- Staggered masonry entrance, image hover/focus, save feedback, basket feedback, loading transitions.

Basket/Collections:
- Add/remove transitions, selection, moving items and reorder feedback.

Board Studio:
- Selection handles, drag preview, object insertion/settle, layers and panel transitions. Motion must never interfere with precise canvas coordinates.

Rooms:
- Consent status, mutual reveal choreography, tracing-paper/overlap animation, connected pieces and shared sheet entrance.

Yearbook:
- Month/chapter transitions, memory insertion and annual recap composition.

Rules:
- Support `prefers-reduced-motion`.
- Do not delay controls.
- Avoid layout shifts.
- Motion communicates state or adds tactile delight.
- Do not let animation break drag/resize/rotation.

---

# 15. RESPONSIVE DESIGN AND ACCESSIBILITY

Build for desktop, tablet and mobile.

- Desktop: full creative editor and precise controls.
- Tablet: adapted panels and touch-friendly canvas.
- Mobile: strong Discover, Basket, Collections, Yearbook and basic board support.

Requirements:
- Semantic HTML and accessible labels.
- Visible focus states.
- Keyboard access for navigation, search, save, menus, dialogs and common actions.
- Alt text based on image metadata; never invent descriptions.
- Good contrast and readable type.
- Touch targets sized appropriately.
- Accessible modal/dialog patterns.
- Reduced-motion mode.
- Alternatives to drag (select then Add; position controls).
- Clear status feedback and errors.

---

# 16. PERFORMANCE, SECURITY AND QUALITY

- Lazy-load Discover images.
- Use right-sized renditions.
- Avoid downloading full-resolution originals for thumbnails.
- Paginate/cursor-fetch.
- Debounce search.
- Handle provider rate limits, timeout and network errors.
- Stable React keys and IDs.
- Prevent duplicate records.
- Validate and sanitise user input.
- Secure private boards and shared-room data.
- Never expose secrets.
- Use error boundaries where appropriate.
- Never show a false Saved status.
- Run lint, type-check and production build scripts where available.
- Test keyboard, touch, desktop, mobile and persistence.
- Fix issues introduced by implementation before declaring success.

---

# 17. BUILD ORDER

Implement in this order. Keep later features architecturally possible but don't claim they're complete before they exist.

### Phase 0 — Audit
Inspect actual repo, package files, routes, styles, current features, duplicate folders, state and provider access. Report. Preserve existing work.

### Phase 1 — Foundation
Shared layout/navigation, route skeleton, typed models, state/persistence abstraction, loading/error/empty conventions. Direct route refresh must work.

### Phase 2 — Hero and Discover
Hero search, provider adapter, search, categories, filters, responsive masonry, pagination, 50–60 result target where provider permits, save/unsave and add-to-basket/collection/board.

### Phase 3 — Basket and Collections
Basket multi-select and bulk actions, collection groups, create/rename/delete, move/copy images, independent data relationships and persistence.

### Phase 4 — Workspaces and Board Management
Multiple workspaces, switching, create/rename/delete, multiple boards, preview, duplicate and reopen.

### Phase 5 — Board Studio
Evaluate canvas library, build Figma-inspired interaction layout, image addition from all sources, drag/drop, move/resize/rotate, layers, text, notes, stickers, shapes, undo/redo, autosave and reopen.

### Phase 6 — Auth and backend
Authentication, ownership, database, storage, security rules, migration from local data where feasible.

### Phase 7 — Visync Rooms
Secure invite/join, participants, explicit shared-piece selection, mutual reveal, meaningful suggestions, accept/reject, shared sheet, unchanged original boards.

### Phase 8 — Yearbook
Create year, add/edit/delete memories, photos/captions/tags, monthly chapters, timeline, editable Year in Review and optional board links.

### Phase 9 — Integration QA
Test full Discover → Basket → Collection → Board journey, workspace isolation, editor, persistence, room privacy, Yearbook, responsive and error cases.

### Phase 10 — Final UI/UX and visual polish
After user supplies references:
- Inspect references.
- Lock design tokens.
- Finalise Hero and animated search.
- Implement polka-dot/paper pattern system.
- Refine Pinterest-style Discover.
- Design Basket, Collections, Workspaces and Board Studio.
- Design Visync Rooms and Yearbook.
- Add final motion, micro-interactions and responsive polish.
- Ensure styling never compromises functionality or drag precision.

---

# 18. ACCEPTANCE TESTS

The first major working release must pass this journey:

1. Open Hero.
2. Search for a topic.
3. Enter Discover with query applied.
4. Browse results and load more pages.
5. Filter by category.
6. Save an image.
7. Unsave an image.
8. Add several images to Basket.
9. Refresh and confirm Basket persists in local mode.
10. Select multiple Basket items.
11. Create a `Travel` group and `Paris` and `Korea` collections.
12. Move selected images into the correct collections.
13. Confirm other independent references remain intact.
14. Create another Workspace.
15. Create a Board.
16. Add images from a Collection/Basket to Board.
17. Drag an image and confirm it moves to the expected position.
18. Resize and rotate it.
19. Add text and note.
20. Change layer order.
21. Undo and redo.
22. Autosave.
23. Refresh and reopen, confirming transforms persist.

Later Room tests:
24. Create Room.
25. Invite second user.
26. Select explicitly shareable board pieces.
27. Confirm both users submit.
28. Reveal only approved pieces.
29. Accept/reject connection.
30. Create separate shared sheet.
31. Verify original boards remain unchanged.

Yearbook tests:
32. Create yearbook.
33. Add dated memories.
34. Confirm month and timeline agree.
35. Create/edit Year in Review.
36. Optionally link a memory to a board item.

---

# 19. FIRST MESSAGE TO GIVE THE USER

After reading this file and inspecting the repository, respond with:
- A concise summary of what Visync is.
- The current repo state.
- What is implemented vs missing.
- Any Pinterest/API or backend blockers.
- The next milestone and exact files expected to change.
- One short set of test steps.

Do not dump a huge command list on the beginner. Do not ask them to repeat requirements already in this brief.

Then start the phased implementation. Do not stop after a static mockup or a proposal. Continue until a genuine blocker or approval point is reached.

**Build Visync as a complete, modular, maintainable product—not a landing-page-only demo.**
