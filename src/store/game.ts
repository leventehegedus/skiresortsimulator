import { create } from 'zustand';
import type { MapId } from '@/lib/config';
import { newGame } from '@/lib/state';
import type { GameState } from '@/lib/types';

interface Store {
  screen: 'select' | 'game';
  pickedMap: MapId;
  game: GameState | null;
  pick: (id: MapId) => void;
  start: () => void;
  backToSelect: () => void;
}

export const useGame = create<Store>((set, get) => ({
  screen: 'select',
  pickedMap: 'hochgrat',
  game: null,
  pick: (id) => set({ pickedMap: id }),
  start: () => set({ screen: 'game', game: newGame(get().pickedMap) }),
  // Changing mountain clears all state (confirmation is the caller's job).
  backToSelect: () => set({ screen: 'select', game: null }),
}));
