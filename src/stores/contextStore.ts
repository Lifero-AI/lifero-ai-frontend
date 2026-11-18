import { create } from 'zustand';
import type { ActiveContext } from '../types/context';

type ContextState = {
  activeContext: ActiveContext | null;
  setActiveContext: (context: ActiveContext | null) => void;
};

export const useContextStore = create<ContextState>((set) => ({
  activeContext: null,
  setActiveContext: (activeContext) => set({ activeContext }),
}));
