"use client";

import { Dialog } from "@/components/dialog";

const LISTS: [string, [string, string][]][] = [
  ["Things on the board", [
    ["Copy", "Ctrl C"], ["Cut", "Ctrl X"], ["Paste things, words or a picture", "Ctrl V"], ["Make a copy right here", "Ctrl D"], ["Choose everything", "Ctrl A"], ["Choose one more", "Shift click"],
    ["Remove", "Delete"], ["Nudge", "Arrows"], ["Nudge further", "Shift Arrows"], ["Bring forward or send back", "] ["], ["Change words", "Double-click"],
  ]],
  ["Everything else", [
    ["Undo", "Ctrl Z"], ["Redo", "Ctrl Shift Z"], ["Select", "V"], ["Hand", "H"], ["Move the view", "Space drag"], ["Zoom", "Ctrl scroll"], ["Move without snapping", "Alt drag"],
    ["Close a panel, or choose nothing", "Esc"], ["This list", "?"],
  ]],
];

export function ShortcutsDialog({ onClose }: { onClose: () => void }) {
  const mac = /Mac|iPhone|iPad/.test(navigator.platform);
  return (
    <Dialog title="Keyboard shortcuts" onClose={onClose}>
      <div className="shortcuts">
        {LISTS.map(([name, list]) => (
          <section key={name}>
            <h3>{name}</h3>
            <dl>{list.map(([what, keys]) => <div key={what}><dt>{what}</dt><dd>{(mac ? keys.replace("Ctrl", "⌘") : keys).split(" ").map((key) => <kbd key={key}>{key}</kbd>)}</dd></div>)}</dl>
          </section>
        ))}
      </div>
      <div className="actions"><button type="button" className="primary" autoFocus onClick={onClose}>Got it</button></div>
    </Dialog>
  );
}
