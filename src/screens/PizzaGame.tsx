import { useEffect, useState } from 'react';
import { BackButton } from '../components/Buttons';
import { GameModal, GameResult, GameHud } from './GameModal';
import { useRunRewards } from '../lib/runRewards';
import { sfx } from '../lib/audio';

const TOPPINGS = ['🍄', '🍅', '🧀', '🫒', '🌶️'];
const ORDERS = 6;

function randomOrder(count: number) {
  const pool = [...TOPPINGS].sort(() => Math.random() - 0.5);
  return pool.slice(0, count);
}

// Level 11 — Little Pizza Chef: place the ordered toppings on the dough
export function PizzaGame({ level, back, patch, save, onNext, isLastLevel, onReplayReset }: {
  level: number; back: () => void; patch: (p: any) => void;
  onNext: () => void; isLastLevel?: boolean; onReplayReset: () => void;
  save: { coins: number; unlockedLevels: number[]; levelScores: Record<number, number> };
}) {
  const [order, setOrder] = useState(0);
  const [placed, setPlaced] = useState<string[]>([]);
  const [needed, setNeeded] = useState<string[]>(() => randomOrder(2));
  const [coins, setCoins] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [flash, setFlash] = useState<'ok' | 'no' | null>(null);
  const [result, setResult] = useState<GameResult | null>(null);
  const [applyRewards, resetRewards] = useRunRewards(patch, save, level);

  const tap = (t: string) => {
    if (flash || result) return;
    if (needed.includes(t) && !placed.includes(t)) {
      sfx.coin();
      const next = [...placed, t];
      setPlaced(next);
      setCoins((c) => c + 3);
      if (next.length === needed.length) {
        setFlash('ok');
        setCorrect((c) => c + 1);
        setTimeout(() => {
          setFlash(null);
          if (order + 1 >= ORDERS) {
            sfx.win();
            const total = coins + 3;
            const stars = total >= 30 ? 3 : total >= 16 ? 2 : 1;
            setTimeout(() => setResult({ win: true, coins: total + 20, stars, score: total }), 300);
          } else {
            sfx.gift();
            setOrder((o) => o + 1);
            setPlaced([]);
            setNeeded(randomOrder(order + 1 < 3 ? 2 : 3));
          }
        }, 700);
      }
    } else {
      sfx.crash();
      setFlash('no');
      setTimeout(() => setFlash(null), 400);
    }
  };

  return (
    <div className="relative flex min-h-dvh flex-col items-center bg-gradient-to-b from-orange-300 to-rose-200 pt-4" dir="rtl">
      <BackButton onClick={() => back()} />
      <GameHud levelName="سرآشپز پیتزا" coins={coins} hearts={3} paused={false} onPause={() => {}} />
      <div className="z-10 mt-3 rounded-3xl bg-white/90 px-6 py-3 text-center shadow">
        <p className="font-black text-slate-700">سفارش {order + 1} از {ORDERS} — اینها را روی خمیر بگذار:</p>
        <div className="mt-1 flex justify-center gap-3 text-3xl">
          {needed.map((t) => (
            <span key={t} className={placed.includes(t) ? 'opacity-30 grayscale' : ''}>{t}</span>
          ))}
        </div>
      </div>
      {/* pizza */}
      <div className={`relative z-10 mt-5 flex h-52 w-52 items-center justify-center rounded-full shadow-xl transition ${flash === 'no' ? 'ring-4 ring-rose-500' : flash === 'ok' ? 'ring-4 ring-green-500' : ''}`}
        style={{ background: 'radial-gradient(circle, #fcd34d 60%, #f59e0b 100%)', border: '10px solid #d97706' }}>
        <div className="grid grid-cols-3 gap-1 text-3xl">
          {placed.map((t, i) => <span key={i}>{t}</span>)}
        </div>
      </div>
      {/* topping buttons */}
      <div className="z-10 mt-6 flex gap-3 text-5xl">
        {TOPPINGS.map((t) => (
          <button key={t} onClick={() => tap(t)} className="bouncy rounded-2xl bg-white p-3 shadow-[0_5px_0_rgba(0,0,0,0.15)]">
            {t}
          </button>
        ))}
      </div>
      <div className="relative w-full">
        {result && (
          <div className="absolute inset-x-0 top-10 z-30 flex justify-center">
            <GameModal result={result} onReplay={() => applyRewards(result, () => { onReplayReset(); resetRewards(); setResult(null); setOrder(0); setPlaced([]); setNeeded(randomOrder(2)); setCoins(0); setCorrect(0); })} onNext={() => applyRewards(result, onNext)}
            isLastLevel={isLastLevel}
            onMap={() => applyRewards(result, back)} />
          </div>
        )}
      </div>
    </div>
  );
}
