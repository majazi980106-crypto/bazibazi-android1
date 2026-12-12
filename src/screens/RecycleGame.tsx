import { useEffect, useState } from 'react';
import { BackButton } from '../components/Buttons';
import { GameModal, GameResult, GameHud } from './GameModal';
import { useRunRewards } from '../lib/runRewards';
import { sfx } from '../lib/audio';

const BINS = [
  { kind: 'paper', label: 'کاغذ', emoji: '📄', color: 'bg-blue-400' },
  { kind: 'glass', label: 'شیشه', emoji: '🫙', color: 'bg-cyan-400' },
  { kind: 'plastic', label: 'پلاستیک', emoji: '🥤', color: 'bg-amber-400' },
  { kind: 'organic', label: 'میوه‌ای', emoji: '🍎', color: 'bg-green-400' },
];
const ITEMS = ['📄', '📃', '🫙', '🍾', '🥤', '🧴', '🍎', '🍌'];
const SORTS = 10;

function randomItem() {
  const map: Record<string, string> = { '📄': 'paper', '📃': 'paper', '🫙': 'glass', '🍾': 'glass', '🥤': 'plastic', '🧴': 'plastic', '🍎': 'organic', '🍌': 'organic' };
  const e = ITEMS[Math.floor(Math.random() * ITEMS.length)];
  return { emoji: e, kind: map[e] };
}

// Level 27 — Recycle Hero: sort 10 items into the matching bins
export function RecycleGame({ level, back, patch, save, onNext, isLastLevel, onReplayReset }: {
  level: number; back: () => void; patch: (p: any) => void;
  onNext: () => void; isLastLevel?: boolean; onReplayReset: () => void;
  save: { coins: number; unlockedLevels: number[]; levelScores: Record<number, number> };
}) {
  const [item, setItem] = useState(randomItem);
  const [count, setCount] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [coins, setCoins] = useState(0);
  const [flash, setFlash] = useState<'ok' | 'no' | null>(null);
  const [result, setResult] = useState<GameResult | null>(null);
  const [applyRewards, resetRewards] = useRunRewards(patch, save, level);

  const sort = (kind: string) => {
    if (flash || result) return;
    if (kind === item.kind) {
      sfx.coin(); setFlash('ok');
      const nc = count + 1;
      setCount(nc); setCorrect((c) => c + 1); setCoins((c) => c + 4);
      if (nc >= SORTS) {
        setTimeout(() => {
          sfx.win();
          const stars = correct + 1 >= 9 ? 3 : correct + 1 >= 6 ? 2 : 1;
          setResult({ win: true, coins: coins + 4 + 20, stars, score: (correct + 1) * 4 });
        }, 400);
        return;
      }
    } else {
      sfx.crash(); setFlash('no');
      setCount((c) => c + 1);
    }
    setTimeout(() => { setFlash(null); setItem(randomItem()); }, 450);
  };

  return (
    <div className="relative flex min-h-dvh flex-col items-center bg-gradient-to-b from-lime-300 to-teal-200 pt-4" dir="rtl">
      <BackButton onClick={() => back()} />
      <GameHud levelName="قهرمان بازیافت" coins={coins} hearts={count} paused={false} onPause={() => {}} />
      <div className="z-10 mt-2 rounded-3xl bg-white/90 px-6 py-2 text-center shadow">
        <p className="font-black text-slate-700">♻️ این را در سبد درست بگذار! ({count} از {SORTS})</p>
        <div className={`mt-1 text-6xl ${flash === 'ok' ? 'ring-4 ring-green-500 rounded-full' : flash === 'no' ? 'ring-4 ring-rose-500 rounded-full' : ''}`}>
          {item.emoji}
        </div>
      </div>
      <div className="z-10 mt-8 grid max-w-md grid-cols-4 gap-3 px-6">
        {BINS.map((b) => (
          <button key={b.kind} onClick={() => sort(b.kind)}
            className={`bouncy flex h-24 flex-col items-center justify-center rounded-2xl text-4xl text-white shadow-[0_5px_0_rgba(0,0,0,0.2)] ${b.color}`}>
            <span>{b.emoji}</span>
            <span className="mt-1 text-xs font-black">{b.label}</span>
          </button>
        ))}
      </div>
      <div className="relative w-full">
        {result && (
          <div className="absolute inset-x-0 top-10 z-30 flex justify-center">
            <GameModal result={result} onReplay={() => applyRewards(result, () => { onReplayReset();
              resetRewards(); setResult(null); setItem(randomItem()); setCount(0); setCorrect(0); setCoins(0); setFlash(null);
            })} onNext={() => applyRewards(result, onNext)}
            isLastLevel={isLastLevel}
            onMap={() => applyRewards(result, back)} />
          </div>
        )}
      </div>
    </div>
  );
}
