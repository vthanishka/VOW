"use client";

import { FormDialog, NameField, nameFrom } from "@/components/dialog";
import { deleteCollection, renameCollection } from "@/lib/collecting";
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

export function DeleteCollection({ collection, onClose, onDone }: Props) {
  return (
    <FormDialog title={`Delete “${collection.name}”?`} submitLabel="Delete collection" danger onClose={onClose}
      change={(l) => deleteCollection(l, collection.id)} onDone={() => onDone(`Deleted “${collection.name}”.`)}>
      <p>Its images stay in Saved, on your boards and in any other collections they’re in. This can’t be undone.</p>
    </FormDialog>
  );
}
