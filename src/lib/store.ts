import { useEffect, useState } from 'react';

export interface DailyReward { lastClaimDate: string | null; streak: number }

export interface SaveData {
  coins: number;
  unlockedLevels: number[];
  levelScores: Record<number, number>; // level -> stars 0-3
  ownedAvatars: string[];
  ownedAccessories: string[];
  selectedAvatar: string;
  selectedAccessory: string | null;
  dailyReward: DailyReward;
  musicOn: boolean;
}

const KEY = 'bazi-bazi-save-v2';
export const today = () => new Date().toISOString().slice(0, 10);
export const DAILY_REWARDS = [50, 75, 100, 150, 200, 250, 500]; // day 1..7

const defaults: SaveData = {
  coins: 100,
  unlockedLevels: [1],
  levelScores: {},
  ownedAvatars: ['cat'],
  ownedAccessories: [],
  selectedAvatar: 'cat',
  selectedAccessory: null,
  dailyReward: { lastClaimDate: null, streak: 0 },
  musicOn: true,
};

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...defaults };
    return { ...defaults, ...JSON.parse(raw) };
  } catch {
    return { ...defaults };
  }
}

export function saveGame(data: SaveData) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch { /* storage unavailable */ }
}

export function useSave(): [SaveData, (patch: Partial<SaveData>) => void] {
  const [data, setData] = useState<SaveData>(loadSave);
  useEffect(() => saveGame(data), [data]);
  const update = (patch: Partial<SaveData>) => setData((d) => ({ ...d, ...patch }));
  return [data, update];
}

// Daily reward: 7-day streak, resets if a day is skipped; once per calendar day
export function claimDaily(data: SaveData): { data: SaveData; reward: number } | null {
  if (data.dailyReward.lastClaimDate === today()) return null;
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const streak = data.dailyReward.lastClaimDate === yesterday ? (data.dailyReward.streak % 7) + 1 : 1;
  const reward = DAILY_REWARDS[streak - 1];
  return {
    data: { ...data, coins: data.coins + reward, dailyReward: { lastClaimDate: today(), streak } },
    reward,
  };
}
