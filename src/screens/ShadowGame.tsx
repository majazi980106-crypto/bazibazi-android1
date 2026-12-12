import { useEffect, useState } from 'react';
import { BackButton } from '../components/Buttons';
import { GameModal, GameResult, GameHud } from './GameModal';
import { useRunRewards } from '../lib/runRewards';
import { sfx } from '../lib/audio';

const TOYS = ['🧸', '🎈', '🚗', '🪀', '⚽', '🩰', '🎸', '🚂'];
const MATCHES = 8;

function makeBoard() {
  const picks = [...TOYS].sort(() => Math.random() - 0.5).slice(0, 6);
  const toys = [...picks].sort(() => Math.random() - 0.5);
  const shadows = [...picks].sort(() => Math.random() - 0.5);
  return { picks, toys, shadows };
}

// Level 15 — Shadow Match: tap a toy then its matching dark silhouette
export function ShadowGame({ level, back, patch, save, onNext, isLastLevel, onReplayReset }: {
  level: number; back: () => void; patch: (p: any) => void;
  onNext: () => void; isLastLevel?: boolean; onReplayReset: () => void;
  save: { coins: number; unlockedLevels: number[]; levelScores: Record<number, number> };
}) {
  const [board, setBoard] = useState(makeBoard);
  const [matched, setMatched] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [coins, setCoins] = useState(0);
  const [flash, setFlash] = useState<'ok' | 'no' | null>(null);
  const [result, setResult] = useState<GameResult | null>(null);
  const [applyRewards, resetRewards] = useRunRewards(patch, save, level);

  const pickToy = (t: string) => {
    if (result || flash || matched.includes(t)) return;
    sfx.tap(); setSelected(t);
  };

  const pickShadow = (t: string) => {
    if (result || flash || !selected) return;
    if (t === selected) {
      sfx.coin(); setFlash('ok');
      const next = [...matched, t];
      setMatched(next); setCoins((c) => c + 5); setSelected(null);
      if (next.length >= MATCHES) {
        sfx.win();
        const stars = coins + 5 >= 30 ? 3 : coins + 5 >= 15 ? 2 : 1;
        setTimeout(() => setResult({ win: true, coins: coins + 5 + 20, stars, score: (coins + 5) }), 300);
      } else setTimeout(() => setFlash(null), 500);
    } else {
      sfx.crash(); setFlash('no'); setSelected(null);
      setTimeout(() => setFlash(null), 400);
    }
  };

  return (
    <div className="relative flex min-h-dvh flex-col items-center bg-gradient-to-b from-slate-400 via-indigo-200 to-amber-200 pt-4" dir="rtl">
      <BackButton onClick={() => back()} />
      <GameHud levelName="بازی سایه‌ها" coins={coins} hearts={matched.length} paused={false} onPause={() => {}} />
      <div className="z-10 mt-2 rounded-3xl bg-white/90 px-6 py-2 text-center shadow">
        <p className="font-black text-slate-700">هر اسباب‌بازی را به سایه‌اش وصل کن! ({matched.length} از {MATCHES})</p>
        <p className="text-xs font-bold text-slate-400">{selected ? 'حالا سایهٔ درست را بزن' : 'اول یک اسباب‌بازی را انتخاب کن'}</p>
      </div>
      {/* toys */}
      <div className="z-10 mt-4 grid max-w-md grid-cols-4 gap-3 px-6">
        {board.toys.map((t) => (
          <button key={t} onClick={() => pickToy(t)}
            className={`bouncy rounded-2xl bg-white p-3 text-4xl shadow-[0_4px_0_rgba(0,0,0,0.15)] ${
              matched.includes(t) ? 'opacity-25' : selected === t ? 'ring-4 ring-green-500' : ''
            }`}>
            {t}
          </button>
        ))}
      </div>
      {/* shadows */}
      <div className="z-10 mt-5 grid max-w-md grid-cols-4 gap-3 px-6">
        {board.shadows.map((t) => (
          <button key={t} onClick={() => pickShadow(t)}
            className={`bouncy rounded-2xl bg-slate-800 p-3 text-4xl shadow-[0_4px_0_rgba(0,0,0,0.25)] ${
              matched.includes(t) ? 'opacity-25' : ''
            } ${flash === 'no' ? 'ring-4 ring-rose-500' : ''}`}
            style={matched.includes(t) || !matched.includes(t) ? { filter: 'brightness(0) invert(0.15)' } : {}}>
            {t}
          </button>
        ))}
      </div>
      <div className="relative w-full">
        {result && (
          <div className="absolute inset-x-0 top-10 z-30 flex justify-center">
            <GameModal result={result} onReplay={() => applyRewards(result, () => { onReplayReset();
              resetRewards(); setResult(null); setBoard(makeBoard()); setMatched([]); setSelected(null); setCoins(0);
            })} onNext={() => applyRewards(result, onNext)}
            isLastLevel={isLastLevel}
            onMap={() => applyRewards(result, back)} />
          </div>
        )}
      </div>
    </div>
  );
}
