import { useEffect, useState } from 'react';
import { BackButton } from '../components/Buttons';
import { GameModal, GameResult, GameHud } from './GameModal';
import { useRunRewards } from '../lib/runRewards';
import { sfx } from '../lib/audio';

const SPOTS = ['🌲', '🌸', '🪨', '🌊'];
const TREASURES = ['💎', '👑', '🏺', '🪙'];
const DIGS = 8;

function makePatches() {
  return SPOTS.flatMap((s) => Array.from({ length: 3 }, () => ({ spot: s, dug: false, treasure: null as string | null, id: Math.random() })))
    .sort(() => Math.random() - 0.5)
    .map((p, i) => ({ ...p, treasure: i < 6 ? TREASURES[Math.floor(Math.random() * TREASURES.length)] : null }));
}

// Level 23 — Pirate Island Treasure: dig sandy spots to find hidden treasure
export function PirateGame({ level, back, patch, save, onNext, isLastLevel, onReplayReset }: {
  level: number; back: () => void; patch: (p: any) => void;
  onNext: () => void; isLastLevel?: boolean; onReplayReset: () => void;
  save: { coins: number; unlockedLevels: number[]; levelScores: Record<number, number> };
}) {
  const [patches, setPatches] = useState(makePatches);
  const [digs, setDigs] = useState(0);
  const [found, setFound] = useState(0);
  const [coins, setCoins] = useState(0);
  const [flash, setFlash] = useState<'ok' | 'no' | null>(null);
  const [result, setResult] = useState<GameResult | null>(null);
  const [applyRewards, resetRewards] = useRunRewards(patch, save, level);

  const dig = (id: number) => {
    if (result || flash) return;
    const p = patches.find((x) => x.id === id)!;
    if (p.dug) return;
    const nextDigs = digs + 1;
    setDigs(nextDigs);
    if (p.treasure) {
      sfx.coin(); setFlash('ok');
      const nf = found + 1;
      setFound(nf); setCoins((c) => c + 8);
      setPatches((ps) => ps.map((x) => (x.id === id ? { ...x, dug: true } : x)));
      if (nf >= 5 || nextDigs >= DIGS) {
        sfx.win();
        const stars = nf >= 5 ? 3 : nf >= 3 ? 2 : 1;
        setTimeout(() => setResult({ win: true, coins: coins + 8 + 20, stars, score: nf * 8 }), 400);
        return;
      }
      setTimeout(() => setFlash(null), 500);
    } else {
      sfx.crash(); setFlash('no');
      setPatches((ps) => ps.map((x) => (x.id === id ? { ...x, dug: true } : x)));
      if (nextDigs >= DIGS) {
        sfx.lose();
        setTimeout(() => setResult({ win: false, coins, stars: 0, score: found * 8 }), 400);
        return;
      }
      setTimeout(() => setFlash(null), 400);
    }
  };

  return (
    <div className="relative flex min-h-dvh flex-col items-center bg-gradient-to-b from-amber-300 to-yellow-200 pt-4" dir="rtl">
      <BackButton onClick={() => back()} />
      <GameHud levelName="گنج جزیره دزدان" coins={coins} hearts={found} paused={false} onPause={() => {}} />
      <div className="z-10 mt-2 rounded-3xl bg-white/90 px-6 py-2 text-center shadow">
        <p className="font-black text-slate-700">🗺️ جای گنج را حفار کن! ({found} گنج از ۵ — {DIGS - digs} بیل باقی)</p>
        <p className="text-xs font-bold text-slate-400">کنار 🌲 درخت و 🌊 دریا حفار نکن — گنج آنجا نیست!</p>
      </div>
      <div className="z-10 mt-4 grid max-w-md grid-cols-3 gap-3 px-6">
        {patches.map((p) => (
          <button key={p.id} onClick={() => dig(p.id)}
            className={`bouncy flex h-20 w-20 flex-col items-center justify-center rounded-2xl p-1 text-3xl shadow-[0_4px_0_rgba(0,0,0,0.15)] ${
              p.dug ? 'bg-stone-400' : 'bg-amber-200'
            } ${flash === 'no' && p.dug && !p.treasure ? 'ring-4 ring-rose-500' : flash === 'ok' && p.dug && p.treasure ? 'ring-4 ring-green-500' : ''}`}>
            {p.dug ? (p.treasure ?? '💨') : <span>{p.spot}</span>}
          </button>
        ))}
      </div>
      <div className="relative w-full">
        {result && (
          <div className="absolute inset-x-0 top-10 z-30 flex justify-center">
            <GameModal result={result} onReplay={() => applyRewards(result, () => { onReplayReset();
              resetRewards(); setResult(null); setPatches(makePatches()); setDigs(0); setFound(0); setCoins(0); setFlash(null);
            })} onNext={() => applyRewards(result, onNext)}
            isLastLevel={isLastLevel}
            onMap={() => applyRewards(result, back)} />
          </div>
        )}
      </div>
    </div>
  );
}
