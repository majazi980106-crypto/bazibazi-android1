import { useRef } from 'react';

export interface SaveShape {
  coins: number;
  unlockedLevels: number[];
  levelScores: Record<number, number>;
}

// Guard so a completed run's rewards are applied exactly once, even on double taps.
// Reset with `reset()` when starting a fresh run (replay).
export function useRunRewards(
  patch: (p: any) => void,
  save: SaveShape,
  level: number
): [apply: (result: { win: boolean; coins: number; stars: number }, then: () => void) => void, reset: () => void] {
  const applied = useRef(false);
  const apply = (result: { win: boolean; coins: number; stars: number }, then: () => void) => {
    if (applied.current) { then(); return; }
    applied.current = true;
    if (result.win) {
      patch({
        coins: save.coins + result.coins,
        levelScores: { ...save.levelScores, [level]: Math.max(save.levelScores[level] ?? 0, result.stars) },
        unlockedLevels: Array.from(new Set([...save.unlockedLevels, level + 1])),
      });
    } else {
      patch({ coins: save.coins + result.coins });
    }
    then();
  };
  return [apply, () => { applied.current = false; }];
}
