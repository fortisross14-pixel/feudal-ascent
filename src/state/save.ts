import type { GameState } from '../types/game';

const SAVE_KEY = 'feudal-ascent-save-v3';

export function saveGame(state: GameState): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Save failed', e);
  }
}

export function loadGame(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    // Defensive: ensure Phase 3 fields exist on older saves
    if (!parsed.character.jobExperience) parsed.character.jobExperience = {};
    if (parsed.character.spouse === undefined) parsed.character.spouse = null;
    if (!parsed.character.courtingPool) parsed.character.courtingPool = [];
    if (!parsed.character.children) parsed.character.children = [];
    if (parsed.character.inRegency === undefined) parsed.character.inRegency = false;
    if (parsed.character.generation === undefined) parsed.character.generation = 1;
    if (!parsed.character.gender) parsed.character.gender = 'male';
    if (parsed.gameOver === undefined) parsed.gameOver = false;
    return parsed;
  } catch (e) {
    console.error('Load failed', e);
    return null;
  }
}

export function clearSave(): void {
  localStorage.removeItem(SAVE_KEY);
}
