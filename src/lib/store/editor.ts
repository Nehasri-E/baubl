"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DECOR_BY_ID } from "../catalog";
import { uid } from "../ids";
import type { Placement, Vec3 } from "../types";

const MAX_PLACEMENTS = 160;
const MAX_HISTORY = 60;

interface EditorState {
  /** Id of the saved draft this working copy belongs to (null = never saved). */
  designId: string | null;
  name: string;
  placements: Placement[];
  past: Placement[][];
  future: Placement[][];
  /** Unsaved changes since the last save/load. */
  dirty: boolean;

  /** Tray selection: which decor the next click will place. */
  armedDecorId: string | null;
  selectedUid: string | null;

  arm: (decorId: string | null) => void;
  select: (uid: string | null) => void;
  place: (decorId: string, position: Vec3) => void;
  removeSelected: () => void;
  undo: () => void;
  redo: () => void;
  restart: () => void;
  setName: (name: string) => void;
  /** Replace the working copy (opening a draft). Clears history. */
  load: (d: { id: string | null; name: string; placements: Placement[] }) => void;
  markSaved: (id: string) => void;
  /** Start a brand-new empty design. */
  reset: () => void;
}

const DEFAULT_NAME = "Untitled tree";

export const useEditor = create<EditorState>()(
  persist(
    (set, get) => {
      /** Apply a new placement list and record the old one for undo. */
      const commit = (next: Placement[], extra: Partial<EditorState> = {}) =>
        set((s) => ({
          placements: next,
          past: [...s.past.slice(-(MAX_HISTORY - 1)), s.placements],
          future: [],
          dirty: true,
          ...extra,
        }));

      return {
        designId: null,
        name: DEFAULT_NAME,
        placements: [],
        past: [],
        future: [],
        dirty: false,
        armedDecorId: null,
        selectedUid: null,

        arm: (decorId) => set({ armedDecorId: decorId, selectedUid: null }),
        select: (uid) => set({ selectedUid: uid }),

        place: (decorId, position) => {
          const decor = DECOR_BY_ID[decorId];
          if (!decor) return;
          const { placements } = get();
          if (placements.length >= MAX_PLACEMENTS && !decor.singleton) return;
          const base = decor.singleton ? placements.filter((p) => p.decorId !== decorId) : placements;
          const next: Placement = {
            uid: uid(),
            decorId,
            position,
            scale: 1,
            rotation: Math.random() * Math.PI * 2,
          };
          commit([...base, next]);
        },

        removeSelected: () => {
          const { selectedUid, placements } = get();
          if (!selectedUid) return;
          commit(
            placements.filter((p) => p.uid !== selectedUid),
            { selectedUid: null },
          );
        },

        undo: () =>
          set((s) => {
            if (!s.past.length) return s;
            const prev = s.past[s.past.length - 1];
            return {
              placements: prev,
              past: s.past.slice(0, -1),
              future: [s.placements, ...s.future],
              selectedUid: null,
              dirty: true,
            };
          }),

        redo: () =>
          set((s) => {
            if (!s.future.length) return s;
            const [next, ...rest] = s.future;
            return {
              placements: next,
              past: [...s.past, s.placements],
              future: rest,
              selectedUid: null,
              dirty: true,
            };
          }),

        restart: () => {
          if (!get().placements.length) return;
          commit([], { selectedUid: null });
        },

        setName: (name) => set({ name, dirty: true }),

        load: ({ id, name, placements }) =>
          set({
            designId: id,
            name,
            placements,
            past: [],
            future: [],
            dirty: false,
            armedDecorId: null,
            selectedUid: null,
          }),

        markSaved: (id) => set({ designId: id, dirty: false }),

        reset: () =>
          set({
            designId: null,
            name: DEFAULT_NAME,
            placements: [],
            past: [],
            future: [],
            dirty: false,
            armedDecorId: null,
            selectedUid: null,
          }),
      };
    },
    {
      name: "baubl:working",
      storage: createJSONStorage(() => localStorage),
      // Rehydrated manually on the playground page to avoid SSR mismatches.
      skipHydration: true,
      partialize: (s) => ({
        designId: s.designId,
        name: s.name,
        placements: s.placements,
        dirty: s.dirty,
      }),
    },
  ),
);

export const DEFAULT_TREE_NAME = DEFAULT_NAME;
