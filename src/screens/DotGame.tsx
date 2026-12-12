import { useEffect, useState } from 'react';
import { BackButton } from '../components/Buttons';
import { GameModal, GameResult, GameHud } from './GameModal';
import { useRunRewards } from '../lib/runRewards';
import { sfx } from '../lib/audio';

const ANIMALS = ['🐣', '🦊', '🐼'];
const POINTS = 15;

// Level 28 — Dot-to-Dot Magic: tap numbered stars in order to reveal an animal
export function DotGame({ level, back, patch, save, onNext, isLastLevel, onReplayReset }: {
  level: number; back: () => void; patch: (p: any) => void;
  onNext: () => void; isLastLevel?: boolean; onReplayReset: () => void;
  save: { coins: number; unlockedLevels: number[]; levelScores: Record<number, number> };
}) {
  const [round, setRound] = useState(0);
  const [next, setNext] = useState(1);
  const [coins, setCoins] = useState(0);
  const [wrong, setWrong] = useState<number | null>(null);
  const [result, setResult] = useState<GameResult | null>(null);
  const [applyRewards, resetRewards] = useRunRewards(patch, save, level);
  const animal = ANIMALS[round % ANIMALS.length];

  const dots = Array.from({ length: POINTS }, (_, i) => ({
    n: i + 1,
    x: 20 + Math.random() * 60,
    y: 10 + Math.random() * 80,
  }));

  const tap = (n: number) => {
    if (result) return;
    if (n === next) {
      sfx.coin();
      setCoins((c) => c + 2);
      if (n === POINTS) {
        sfx.gift();
        setTimeout(() => {
          if (round + 1 >= 3) {
            sfx.win();
            const total = coins + 2;
            const stars = total >= 80 ? 3 : total >= 50 ? 2 : 1;
            setTimeout(() => setResult({ win: true, coins: total + 20, stars, score: total }), 300);
          } else { setRound((r) => r + 1); setNext(1); }
        }, 800);
        setNext(n + 1);
        return;
      }
      setNext(n + 1);
    } else {
      sfx.crash();
      setWrong(n);
      setTimeout(() => setWrong(null), 400);
    }
  };

  return (
    <div className="relative flex min-h-dvh flex-col items-center bg-gradient-to-b from-indigo-300 to-purple-200 pt-4" dir="rtl">
      <BackButton onClick={() => back()} />
      <GameHud levelName="نقطه به نقطه جادویی" coins={coins} hearts={next} paused={false} onPause={() => {}} />
      <div className="z-10 mt-2 rounded-3xl bg-white/90 px-6 py-2 text-center shadow">
        <p className="font-black text-slate-700">✨ ستاره‌ها را به ترتیب بزن ({next} از {POINTS})</p>
        {next > POINTS && <div className="text-7xl animate-bounce">{animal}</div>}
      </div>
      <div className="relative z-10 mt-4 h-[420px] w-[340px] rounded-3xl bg-white/70 shadow-xl" style={{ maxWidth: '92vw' }}>
        {dots.map((d) => (
          <button key={d.n} onClick={() => tap(d.n)}
            className={`absolute flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-sm font-black shadow ${
              d.n < next ? 'bg-green-400 text-white' : d.n === next ? 'animate-pulse bg-amber-400 text-white' : 'bg-white text-slate-600'
            } ${wrong === d.n ? 'ring-4 ring-rose-500' : ''}`}
            style={{ left: `${d.x}%`, top: `${d.y}%` }}>
            {d.n}
          </button>
        ))}
        {next > POINTS && (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-9xl animate-bounce">{animal}</span>
          </div>
        )}
        {result && (
          <div className="absolute inset-0 z-30">
            <GameModal result={result} onReplay={() => applyRewards(result, () => { onReplayReset();
              resetRewards(); setResult(null); setRound(0); setNext(1); setCoins(0); setWrong(null);
            })} onNext={() => applyRewards(result, onNext)}
            isLastLevel={isLastLevel}
            onMap={() => applyRewards(result, back)} />
          </div>
        )}
      </div>
    </div>
  );
}
