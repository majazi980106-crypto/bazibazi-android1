import { useEffect, useRef, useState } from 'react';
import { BackButton } from '../components/Buttons';
import { GameModal, GameResult, GameHud, PauseOverlay } from './GameModal';
import { useRunRewards } from '../lib/runRewards';
import { sfx } from '../lib/audio';

const W = 360, H = 560, GOAL_SECONDS = 45;
const FISH = [
  { color: 'قرمز', emoji: '🐟' }, { color: 'زرد', emoji: '🐠' }, { color: 'آبی', emoji: '🐡' },
];

// Level 13 — Rainbow Fishing: cast the rod, catch the requested colored fish
export function FishingGame({ level, back, patch, save, onNext, isLastLevel, onReplayReset }: {
  level: number; back: () => void; patch: (p: any) => void;
  onNext: () => void; isLastLevel?: boolean; onReplayReset: () => void;
  save: { coins: number; unlockedLevels: number[]; levelScores: Record<number, number> };
}) {
  const [caught, setCaught] = useState(0);
  const [coins, setCoins] = useState(0);
  const [flash, setFlash] = useState<'ok' | 'no' | null>(null);
  const [result, setResult] = useState<GameResult | null>(null);
  const [applyRewards, resetRewards] = useRunRewards(patch, save, level);
  const [target, setTarget] = useState(0);
  const pondRef = useRef(FISH.flatMap((f, i) => Array.from({ length: 4 }, () => ({ ...f, id: Math.random() }))));

  useEffect(() => {
    pondRef.current = FISH.flatMap((f) => Array.from({ length: 4 }, () => ({ ...f, id: Math.random() })));
    setCaught(0); setCoins(0); setResult(null); setFlash(null);
    setTarget(Math.floor(Math.random() * FISH.length));
  }, []);

  const cast = (fish: { color: string }) => {
    if (result || flash) return;
    if (fish.color === FISH[target].color) {
      sfx.coin(); setFlash('ok');
      const next = caught + 1;
      setCaught(next); setCoins((c) => c + 6);
      pondRef.current = pondRef.current.filter((f) => f.color !== fish.color || Math.random() < 0.5);
      if (next >= 8) {
        sfx.win();
        const stars = next >= 10 ? 3 : next >= 8 ? 2 : 1;
        setTimeout(() => setResult({ win: true, coins: coins + 6 + 20, stars, score: next * 6 }), 300);
      } else {
        setTimeout(() => { setFlash(null); setTarget(Math.floor(Math.random() * FISH.length)); }, 600);
      }
    } else {
      sfx.crash(); setFlash('no');
      setTimeout(() => setFlash(null), 400);
    }
  };

  return (
    <div className="relative flex min-h-dvh flex-col items-center bg-gradient-to-b from-sky-300 via-cyan-200 to-blue-300 pt-4" dir="rtl">
      <BackButton onClick={() => back()} />
      <GameHud levelName="ماهیگیری رنگین‌کمان" coins={coins} hearts={caught} paused={false} onPause={() => {}} />
      <div className="z-10 mt-2 rounded-3xl bg-white/90 px-6 py-2 text-center shadow">
        <p className="font-black text-slate-700">ماهی {FISH[target].color} را پیدا کن! ({caught} از ۸)</p>
      </div>
      <div className="relative z-10 mt-4 w-full max-w-md rounded-3xl bg-cyan-600 p-4 shadow-xl" style={{ minHeight: 380, maxWidth: '92vw' }}>
        <div className="grid grid-cols-3 gap-3">
          {pondRef.current.map((f) => (
            <button key={f.id} onClick={() => cast(f)}
              className={`bouncy rounded-2xl bg-cyan-500/50 p-2 text-5xl shadow ${flash === 'no' ? 'opacity-80' : ''}`}>
              {f.emoji}
            </button>
          ))}
        </div>
        {result && (
          <div className="absolute inset-0 z-30">
            <GameModal result={result} onReplay={() => applyRewards(result, () => { onReplayReset();
              resetRewards(); setResult(null); setCaught(0); setCoins(0); setFlash(null);
              pondRef.current = FISH.flatMap((f) => Array.from({ length: 4 }, () => ({ ...f, id: Math.random() })));
            })} onNext={() => applyRewards(result, onNext)}
            isLastLevel={isLastLevel}
            onMap={() => applyRewards(result, back)} />
          </div>
        )}
      </div>
      <p className="z-10 mt-3 rounded-full bg-white/80 px-5 py-1.5 font-black text-sky-700">🪝 روی ماهی درست بزن تا قلاب شود!</p>
    </div>
  );
}
