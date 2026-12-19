"use client";

import { repo } from "./repo";
import { useEditor } from "./store/editor";
import type { User } from "./types";

/**
 * Save the current working copy as a draft. Used by the "Save draft" button and by the
 * auto-save that runs when someone leaves the playground with unsaved changes.
 * Returns the design id, or null when there was nothing to save.
 */
export async function saveWorkingDraft(user: User): Promise<string | null> {
  const { designId, name, placements, dirty, markSaved } = useEditor.getState();
  if (!dirty || placements.length === 0) return designId;
  const saved = await repo.saveDesign({
    id: designId ?? undefined,
    ownerId: user.id,
    ownerName: user.name,
    name,
    status: "DRAFT",
    placements,
  });
  markSaved(saved.id);
  return saved.id;
}
