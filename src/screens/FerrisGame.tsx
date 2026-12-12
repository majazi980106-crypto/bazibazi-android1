import { useEffect, useState } from 'react';
import { BackButton } from '../components/Buttons';
import { GameModal, GameResult, GameHud } from './GameModal';
import { useRunRewards } from '../lib/runRewards';
import { sfx } from '../lib/audio';

const PASSENGERS = [
  { id: 'red', emoji: '🦁', color: 'bg-rose-400', label: 'قرمز' },
  { id: 'blue', emoji: '🐘', color: 'bg-sky-400', label: 'آبی' },
  { id: 'green', emoji: '🐊', color: 'bg-green-400', label: 'سبز' },
  { id: 'yellow', emoji: '🦆', color: 'bg-amber-400', label: 'زرد' },
];
const LOADS = 8;

function randomPassenger() {
  return PASSENGERS[Math.floor(Math.random() * PASSENGERS.length)];
}

// Level 29 — Carnival Ferris Wheel: seat each animal in its matching colored cabin
export function FerrisGame({ level, back, patch, save, onNext, isLastLevel, onReplayReset }: {
  level: number; back: () => void; patch: (p: any) => void;
  onNext: () => void; isLastLevel?: boolean; onReplayReset: () => void;
  save: { coins: number; unlockedLevels: number[]; levelScores: Record<number, number> };
}) {
  const [passenger, setPassenger] = useState(randomPassenger);
  const [seated, setSeated] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [coins, setCoins] = useState(0);
  const [flash, setFlash] = useState<'ok' | 'no' | null>(null);
  const [result, setResult] = useState<GameResult | null>(null);
  const [applyRewards, resetRewards] = useRunRewards(patch, save, level);

  const seat = (id: string) => {
    if (flash || result) return;
    if (id === passenger.id) {
      sfx.coin(); setFlash('ok');
      const ns = seated + 1;
      setSeated(ns); setCorrect((c) => c + 1); setCoins((c) => c + 4);
      if (ns >= LOADS) {
        setTimeout(() => {
          sfx.win();
          const stars = correct + 1 >= 7 ? 3 : correct + 1 >= 5 ? 2 : 1;
          setResult({ win: true, coins: coins + 4 + 20, stars, score: (correct + 1) * 4 });
        }, 400);
        return;
      }
    } else {
      sfx.crash(); setFlash('no');
      setSeated((s) => s + 1);
    }
    setTimeout(() => { setFlash(null); setPassenger(randomPassenger()); }, 450);
  };

  return (
    <div className="relative flex min-h-dvh flex-col items-center bg-gradient-to-b from-sky-300 via-pink-200 to-amber-200 pt-4" dir="rtl">
      <BackButton onClick={() => back()} />
      <GameHud levelName="شهربازی شاد" coins={coins} hearts={seated} paused={false} onPause={() => {}} />
      <div className="z-10 mt-2 rounded-3xl bg-white/90 px-6 py-2 text-center shadow">
        <p className="font-black text-slate-700">🎡 صندلی درست را پیدا کن! ({seated} از {LOADS})</p>
        <div className={`mt-1 text-6xl ${flash === 'ok' ? 'rounded-full ring-4 ring-green-500' : flash === 'no' ? 'rounded-full ring-4 ring-rose-500' : ''}`}>
          {passenger.emoji}
        </div>
      </div>
      <div className="z-10 mt-8 grid max-w-md grid-cols-4 gap-3 px-6">
        {PASSENGERS.map((p) => (
          <button key={p.id} onClick={() => seat(p.id)}
            className={`bouncy flex h-24 flex-col items-center justify-center rounded-full text-3xl text-white shadow-[0_5px_0_rgba(0,0,0,0.2)] ${p.color}`}>
            <span className="text-3xl">🛋️</span>
            <span className="mt-1 text-xs font-black">{p.label}</span>
          </button>
        ))}
      </div>
      <div className="relative w-full">
        {result && (
          <div className="absolute inset-x-0 top-10 z-30 flex justify-center">
            <GameModal result={result} onReplay={() => applyRewards(result, () => { onReplayReset();
              resetRewards(); setResult(null); setPassenger(randomPassenger()); setSeated(0); setCorrect(0); setCoins(0); setFlash(null);
            })} onNext={() => applyRewards(result, onNext)}
            isLastLevel={isLastLevel}
            onMap={() => applyRewards(result, back)} />
          </div>
        )}
      </div>
    </div>
  );
}
