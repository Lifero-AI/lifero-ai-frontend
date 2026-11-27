import { create } from 'zustand';

type ChatState = {
  /** Modèle choisi par l'utilisateur ; null = laisser l'application choisir (modèle de la conversation, sinon le premier). */
  selectedModel: string | null;
  setSelectedModel: (id: string | null) => void;
};

export const useChatStore = create<ChatState>((set) => ({
  selectedModel: null,
  setSelectedModel: (selectedModel) => set({ selectedModel }),
}));
