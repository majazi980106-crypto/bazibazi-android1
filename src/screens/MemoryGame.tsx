import { useEffect, useState } from 'react';
import { BackButton } from '../components/Buttons';
import { GameModal, GameResult, GameHud } from './GameModal';
import { useRunRewards } from '../lib/runRewards';
import { sfx } from '../lib/audio';

const FRUITS = ['🍎', '🍌', '🍇', '🍓', '🍑', '🍍'];

function deal() {
  const deck = [...FRUITS, ...FRUITS].sort(() => Math.random() - 0.5);
  return deck.map((f, i) => ({ id: i, fruit: f, flipped: false, done: false }));
}

// Level 17 — Fruit Memory: flip cards and match all 6 fruit pairs
export function MemoryGame({ level, back, patch, save, onNext, isLastLevel, onReplayReset }: {
  level: number; back: () => void; patch: (p: any) => void;
  onNext: () => void; isLastLevel?: boolean; onReplayReset: () => void;
  save: { coins: number; unlockedLevels: number[]; levelScores: Record<number, number> };
}) {
  const [cards, setCards] = useState(deal);
  const [picked, setPicked] = useState<number[]>([]);
  const [matched, setMatched] = useState(0);
  const [coins, setCoins] = useState(0);
  const [lock, setLock] = useState(false);
  const [result, setResult] = useState<GameResult | null>(null);
  const [applyRewards, resetRewards] = useRunRewards(patch, save, level);

  const flip = (i: number) => {
    if (lock || result) return;
    const card = cards[i];
    if (card.flipped || card.done) return;
    sfx.tap();
    const next = cards.map((c, j) => (j === i ? { ...c, flipped: true } : c));
    setCards(next);
    const sel = [...picked, i];
    if (sel.length < 2) { setPicked(sel); return; }
    setLock(true);
    const [a, b] = sel;
    if (next[a].fruit === next[b].fruit) {
      sfx.coin();
      setTimeout(() => {
        const done = next.map((c, j) => (j === a || j === b ? { ...c, done: true } : c));
        setCards(done); setPicked([]); setLock(false);
        setMatched((m) => {
          const nm = m + 1;
          setCoins((co) => co + 5);
          if (nm >= FRUITS.length) {
            sfx.win();
            setTimeout(() => setResult({ win: true, coins: 30 + 20, stars: 3, score: 30 }), 300);
          }
          return nm;
        });
      }, 500);
    } else {
      sfx.crash();
      setTimeout(() => {
        setCards(next.map((c, j) => (j === a || j === b ? { ...c, flipped: false } : c)));
        setPicked([]); setLock(false);
      }, 800);
    }
  };

  return (
    <div className="relative flex min-h-dvh flex-col items-center bg-gradient-to-b from-lime-300 to-emerald-200 pt-4" dir="rtl">
      <BackButton onClick={() => back()} />
      <GameHud levelName="حافظه میوه‌ها" coins={coins} hearts={matched} paused={false} onPause={() => {}} />
      <p className="z-10 mt-2 rounded-full bg-white/90 px-5 py-1.5 font-black text-emerald-700">جفت میوه‌ها را پیدا کن! ({matched} از ۶)</p>
      <div className="z-10 mt-5 grid grid-cols-3 gap-3">
        {cards.map((c, i) => (
          <button key={c.id} onClick={() => flip(i)}
            className={`bouncy flex h-24 w-24 items-center justify-center rounded-2xl text-5xl shadow-[0_5px_0_rgba(0,0,0,0.15)] ${
              c.done ? 'bg-green-100 opacity-40' : c.flipped ? 'bg-white' : 'bg-emerald-500'
            }`}>
            {c.flipped || c.done ? c.fruit : '❓'}
          </button>
        ))}
      </div>
      <div className="relative w-full">
        {result && (
          <div className="absolute inset-x-0 top-10 z-30 flex justify-center">
            <GameModal result={result} onReplay={() => applyRewards(result, () => { onReplayReset();
              resetRewards(); setResult(null); setCards(deal()); setPicked([]); setMatched(0); setCoins(0); setLock(false);
            })} onNext={() => applyRewards(result, onNext)}
            isLastLevel={isLastLevel}
            onMap={() => applyRewards(result, back)} />
          </div>
        )}
      </div>
    </div>
  );
}
