"use client";

import { FormDialog, NameField, nameFrom } from "@/components/dialog";
import { Folder } from "@/components/folder";
import { deleteCollection, recolourCollection, renameCollection } from "@/lib/collecting";
import { FOLDER_COLORS, folderColor, folderColors, type FolderColor } from "@/lib/folders";
import type { Collection } from "@/lib/types";

type Props = { collection: Collection; onClose: () => void; onDone: (message: string) => void };

export function RenameCollection({ collection, onClose, onDone }: Props) {
  return (
    <FormDialog title="Rename collection" submitLabel="Save" onClose={onClose}
      change={(l, form) => renameCollection(l, collection.id, nameFrom(form))} onDone={(form) => onDone(`Renamed to “${nameFrom(form)}”.`)}>
      <NameField defaultValue={collection.name} />
    </FormDialog>
  );
}

export function RecolourCollection({ collection, onClose, onDone }: Props) {
  return (
    <FormDialog title="Pick a folder colour" submitLabel="Save" onClose={onClose}
      change={(l, form) => recolourCollection(l, collection.id, form.get("color") as FolderColor)} onDone={() => onDone(`New colour for “${collection.name}”.`)}>
      <fieldset className="folder-colors">
        <legend className="visually-hidden">Folder colour</legend>
        {folderColors.map((color) => (
          <label key={color} title={FOLDER_COLORS[color].label}>
            <input type="radio" name="color" value={color} defaultChecked={color === folderColor(collection)} className="visually-hidden" />
            <Folder color={color} />
            <span className="visually-hidden">{FOLDER_COLORS[color].label}</span>
          </label>
        ))}
      </fieldset>
    </FormDialog>
  );
}

export function DeleteCollection({ collection, onClose, onDone }: Props) {
  return (
    <FormDialog title={`Delete “${collection.name}”?`} submitLabel="Delete collection" danger onClose={onClose}
      change={(l) => deleteCollection(l, collection.id)} onDone={() => onDone(`Deleted “${collection.name}”.`)}>
      <p>Its images stay in Saved, on your boards and in any other collections they’re in. This can’t be undone.</p>
    </FormDialog>
  );
}
