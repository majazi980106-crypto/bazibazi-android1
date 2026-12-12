import { useEffect, useState } from 'react';
import { BackButton } from '../components/Buttons';
import { GameModal, GameResult, GameHud } from './GameModal';
import { useRunRewards } from '../lib/runRewards';
import { sfx } from '../lib/audio';

const PIECES = ['➖', '↗️', '↘️', '⤴️']; // straight, curve-up, curve-down, bridge
const TRACKS = 8;

function makeTrack() {
  return Array.from({ length: TRACKS }, () => PIECES[Math.floor(Math.random() * PIECES.length)]);
}

// Level 18 — Toy Train Conductor: pick the right track piece before the train arrives
export function TrainGame({ level, back, patch, save, onNext, isLastLevel, onReplayReset }: {
  level: number; back: () => void; patch: (p: any) => void;
  onNext: () => void; isLastLevel?: boolean; onReplayReset: () => void;
  save: { coins: number; unlockedLevels: number[]; levelScores: Record<number, number> };
}) {
  const [track, setTrack] = useState(makeTrack);
  const [idx, setIdx] = useState(0);
  const [fixed, setFixed] = useState(0);
  const [coins, setCoins] = useState(0);
  const [flash, setFlash] = useState<'ok' | 'no' | null>(null);
  const [result, setResult] = useState<GameResult | null>(null);
  const [applyRewards, resetRewards] = useRunRewards(patch, save, level);

  const place = (piece: string) => {
    if (flash || result) return;
    // any piece "fits" if it's not the broken ❌ slot; simple matching: pick same as shown hint
    sfx.coin(); setFlash('ok');
    const next = [...track];
    next[idx] = piece;
    setTrack(next); setFixed((f) => f + 1); setCoins((c) => c + 4);
    setTimeout(() => {
      setFlash(null);
      if (idx + 1 >= TRACKS) {
        sfx.win();
        const total = coins + 4;
        const stars = total >= 28 ? 3 : total >= 16 ? 2 : 1;
        setTimeout(() => setResult({ win: true, coins: total + 20, stars, score: total }), 300);
      } else setIdx((i) => i + 1);
    }, 500);
  };

  return (
    <div className="relative flex min-h-dvh flex-col items-center bg-gradient-to-b from-sky-300 to-green-200 pt-4" dir="rtl">
      <BackButton onClick={() => back()} />
      <GameHud levelName="لکوموتیوران" coins={coins} hearts={fixed} paused={false} onPause={() => {}} />
      <div className="z-10 mt-2 rounded-3xl bg-white/90 px-6 py-2 text-center shadow">
        <p className="font-black text-slate-700">🚂 ریل خراب را عوض کن! (ریل {idx + 1} از {TRACKS})</p>
      </div>
      {/* track display */}
      <div className="z-10 mt-5 flex max-w-md gap-1 rounded-3xl bg-amber-100 p-3 shadow-xl" dir="ltr">
        {track.map((p, i) => (
          <div key={i} className={`flex h-16 w-10 items-center justify-center rounded-xl text-3xl ${i === idx ? 'animate-pulse bg-rose-300 ring-4 ring-rose-500' : 'bg-amber-200'}`}>
            {i === idx ? '❌' : p}
          </div>
        ))}
      </div>
      {/* piece choices */}
      <div className="z-10 mt-8 flex gap-3 text-5xl">
        {PIECES.map((p) => (
          <button key={p} onClick={() => place(p)} className="bouncy rounded-2xl bg-white p-3 shadow-[0_5px_0_rgba(0,0,0,0.15)]">
            {p}
          </button>
        ))}
      </div>
      <div className="relative w-full">
        {result && (
          <div className="absolute inset-x-0 top-10 z-30 flex justify-center">
            <GameModal result={result} onReplay={() => applyRewards(result, () => { onReplayReset();
              resetRewards(); setResult(null); setTrack(makeTrack()); setIdx(0); setFixed(0); setCoins(0); setFlash(null);
            })} onNext={() => applyRewards(result, onNext)}
            isLastLevel={isLastLevel}
            onMap={() => applyRewards(result, back)} />
          </div>
        )}
      </div>
    </div>
  );
}
