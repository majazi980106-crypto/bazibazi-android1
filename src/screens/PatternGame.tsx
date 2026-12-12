import { useEffect, useMemo, useState } from 'react';
import { BackButton, BouncyButton } from '../components/Buttons';
import { GameModal, GameResult, GameHud } from './GameModal';
import { useRunRewards } from '../lib/runRewards';
import { sfx } from '../lib/audio';

const SHAPES = ['🔴', '🔵', '⭐', '🟢', '🟠', '🟣'];
const PUZZLES = 10;

interface Puzzle { seq: string[]; answer: string; options: string[]; }

function makePuzzle(round: number): Puzzle {
  const a = SHAPES[Math.floor(Math.random() * SHAPES.length)];
  let b = SHAPES[Math.floor(Math.random() * SHAPES.length)];
  if (b === a) b = SHAPES[(SHAPES.indexOf(a) + 1) % SHAPES.length];
  // variety: later rounds mix harder patterns
  const pat = round < 3 ? [a, a, b] : round < 6 ? [a, b, a] : [a, b, b];
  const seq = [pat[0], pat[1], pat[2], pat[0], pat[1]];
  const answer = pat[2];
  const options = [answer];
  while (options.length < 3) {
    const o = SHAPES[Math.floor(Math.random() * SHAPES.length)];
    if (!options.includes(o)) options.push(o);
  }
  options.sort(() => Math.random() - 0.5);
  return { seq, answer, options };
}

// Level 7 — Pattern Detective: find the next shape in the sequence
export function PatternGame({ level, back, patch, save, onNext, isLastLevel, onReplayReset }: {
  level: number; back: () => void; patch: (p: any) => void;
  onNext: () => void; isLastLevel?: boolean; onReplayReset: () => void;
  save: { coins: number; unlockedLevels: number[]; levelScores: Record<number, number> };
}) {
  const [round, setRound] = useState(0);
  const [coins, setCoins] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [flash, setFlash] = useState<'ok' | 'no' | null>(null);
  const [result, setResult] = useState<GameResult | null>(null);
  const [applyRewards, resetRewards] = useRunRewards(patch, save, level);
  const puzzle = useMemo(() => makePuzzle(round), [round]);

  useEffect(() => { if (!result) return; }, [result]);

  const tap = (choice: string) => {
    if (flash) return;
    if (choice === puzzle.answer) {
      sfx.coin(); setFlash('ok');
      setCoins((c) => c + 4); setCorrect((c) => c + 1);
      setTimeout(() => {
        setFlash(null);
        if (round + 1 >= PUZZLES) {
          sfx.win();
          const total = coins + 4;
          const stars = total >= 32 ? 3 : total >= 16 ? 2 : 1;
          setTimeout(() => setResult({ win: true, coins: total + 20, stars, score: total }), 300);
        } else setRound((r) => r + 1);
      }, 600);
    } else {
      sfx.crash(); setFlash('no');
      setTimeout(() => setFlash(null), 400);
    }
  };

  return (
    <div className="relative flex min-h-dvh flex-col items-center bg-gradient-to-b from-violet-300 to-sky-200 pt-4" dir="rtl">
      <BackButton onClick={() => back()} />
      <GameHud levelName="کارآگاه الگوها" coins={coins} hearts={3} paused={false} onPause={() => {}} />
      <div className="z-10 mt-6 w-full max-w-md rounded-3xl bg-white/90 p-6 text-center shadow">
        <p className="text-lg font-black text-slate-700">کدام ادامهٔ الگوست؟ (مرحله {round + 1} از {PUZZLES})</p>
        <div className="mt-4 flex justify-center gap-2 text-5xl" dir="ltr">
          {puzzle.seq.map((s, i) => <span key={i}>{s}</span>)}
          <span className="animate-pulse rounded-xl bg-amber-200 px-2">؟</span>
        </div>
      </div>
      <div className={`z-10 mt-8 flex gap-4 text-6xl ${flash === 'no' ? 'opacity-60' : ''}`}>
        {puzzle.options.map((o) => (
          <button
            key={o}
            onClick={() => tap(o)}
            className={`bouncy rounded-2xl bg-white p-4 shadow-[0_5px_0_rgba(0,0,0,0.15)] ${
              flash === 'ok' && o === puzzle.answer ? 'ring-4 ring-green-500' : ''
            } ${flash === 'no' ? 'ring-4 ring-rose-500' : ''}`}
          >
            {o}
          </button>
        ))}
      </div>
      <div className="relative w-full">
        {result && (
          <div className="absolute inset-x-0 top-12 z-30 flex justify-center">
            <GameModal result={result} onReplay={() => applyRewards(result, () => { onReplayReset(); resetRewards(); setResult(null); setRound(0); setCorrect(0); setCoins(0); })} onNext={() => applyRewards(result, onNext)}
            isLastLevel={isLastLevel}
            onMap={() => applyRewards(result, back)} />
          </div>
        )}
      </div>
    </div>
  );
}
