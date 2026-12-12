import { useMemo, useState } from 'react';
import { ShoppingBasket } from 'lucide-react';
import { BackButton, BouncyButton } from '../components/Buttons';
import { GameModal, GameResult, GameHud, PauseOverlay } from './GameModal';
import { useRunRewards } from '../lib/runRewards';
import { sfx } from '../lib/audio';

const SHELF = ['🍎', '🍌', '🥕', '🥛', '🍞', '🧀', '🍇', '🍓', '🥦', '🍪', '🧃', '🥚', '🐟', '🍯', '🍅', '🥔'];
const ROUNDS = 10;

// Level 6 — Supermarket Fun: tap the 3 listed items into the cart, 5 rounds
export function MarketGame({ level, back, patch, save, onNext, isLastLevel, onReplayReset }: {
  level: number; back: () => void; patch: (p: any) => void;
  onNext: () => void; isLastLevel?: boolean; onReplayReset: () => void;
  save: { coins: number; unlockedLevels: number[]; levelScores: Record<number, number> };
}) {
  const [round, setRound] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [coins, setCoins] = useState(0);
  const [wrongFlash, setWrongFlash] = useState<string | null>(null);
  const [result, setResult] = useState<GameResult | null>(null);
  const [applyRewards, resetRewards] = useRunRewards(patch, save, level);

  const list = useMemo(() => {
    const pool = [...SHELF].sort(() => Math.random() - 0.5);
    // variety: rounds 4+ ask for 4 items
    return pool.slice(0, round >= 3 ? 4 : 3);
  }, [round]);
  const collected = useMemo(() => new Set<string>(), [round]);

  const tap = (item: string) => {
    if (collected.has(item)) return;
    if (list.includes(item)) {
      sfx.coin();
      collected.add(item);
      setCoins((c) => c + 2);
      setCorrect((c) => c + 1);
      if (collected.size === list.length) {
        if (round + 1 >= ROUNDS) {
          sfx.win();
          const total = coins + 2;
          const stars = total >= 36 ? 3 : total >= 20 ? 2 : 1;
          setTimeout(() => setResult({ win: true, coins: total + 20, stars, score: total }), 300);
        } else {
          setTimeout(() => { sfx.gift(); setRound((r) => r + 1); }, 600);
        }
      }
    } else {
      sfx.crash();
      setWrongFlash(item);
      setTimeout(() => setWrongFlash(null), 400);
    }
  };

  const exitToMap = () => back();
  const replay = () => {
    if (result) applyRewards(result, () => {
      resetRewards(); setResult(null); setRound(0); setCorrect(0); setCoins(0);
    });
  };

  return (
    <div className="relative flex min-h-dvh flex-col items-center bg-gradient-to-b from-rose-300 to-amber-200 pt-4" dir="rtl">
      <BackButton onClick={exitToMap} />
      <GameHud levelName="بازی فروشگاه" coins={coins} hearts={3} paused={false} onPause={() => {}} />
      <div className="z-10 mt-4 w-full max-w-md rounded-3xl bg-white/90 p-4 text-center shadow">
        <div className="flex items-center justify-center gap-2 font-black text-slate-700">
          <ShoppingBasket size={22} /> فهرست خرید (مرحله {round + 1} از {RoundsLabel(ROUNDS)})
        </div>
        <div className="mt-2 flex justify-center gap-3 text-4xl flex-wrap">
          {list.map((item) => (
            <span key={item} className={collected.has(item) ? 'opacity-30 grayscale' : ''}>{item}</span>
          ))}
        </div>
      </div>
      <div className="z-10 mt-4 grid max-w-md grid-cols-4 gap-3 px-6">
        {SHELF.map((item) => (
          <button
            key={item}
            onClick={() => tap(item)}
            className={`bouncy rounded-2xl bg-white p-3 text-4xl shadow-[0_4px_0_rgba(0,0,0,0.15)] ${
              wrongFlash === item ? 'ring-4 ring-rose-500' : ''
            } ${collected.has(item) ? 'opacity-25' : ''}`}
          >
            {item}
          </button>
        ))}
      </div>
      <div className="z-10 mt-4 rounded-full bg-white/90 px-5 py-2 text-lg font-black text-slate-600">
        جمع‌آوری شده: {collected.size} از {list.length}
      </div>
      <div className="relative">
        {result && (
          <GameModal result={result} onReplay={() => { replay(); onReplayReset(); }} onNext={() => applyRewards(result, onNext)}
            isLastLevel={isLastLevel}
            onMap={() => applyRewards(result, exitToMap)} />
        )}
      </div>
    </div>
  );
}

const RoundsLabel = (n: number) => n;
