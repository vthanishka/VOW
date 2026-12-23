# Visync

A place to discover images, collect them, make vision boards, connect with friends and remember your year. This is a portfolio project, designed for laptops.

## Run it

You need Node.js 22.18 or newer. In this folder, run:

```bash
npm install
npm run dev
```

Then open http://localhost:3000. Press Ctrl+C in the terminal to stop.

## What works

Phase 1 is done: navigation, a page for each section, and workspaces you can create, rename, switch and delete. Sections that aren't built yet say so.

Workspaces are saved in your browser only. Clearing your browser's site data deletes them, and they won't appear on another computer.

## Checks

```bash
npm run typecheck
npm test
npm run build
```

## Where things are

- `app/`: the pages
- `components/`: pieces of interface the pages share
- `lib/`: data types, rules and saving
- `VISYNC_MASTER_SPEC.md`: the full plan, with the latest decisions at the top
- `CLAUDE.md`: instructions for Claude Code
