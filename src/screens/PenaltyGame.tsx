import { useEffect, useState } from 'react';
import { BackButton } from '../components/Buttons';
import { GameModal, GameResult, GameHud } from './GameModal';
import { useRunRewards } from '../lib/runRewards';
import { sfx } from '../lib/audio';

const CORNERS = ['↖️', '↗️', '↙️', '↘️'];
const SHOTS = 8;

// Level 26 — Penalty Champion: pick a corner to shoot past the robot keeper
export function PenaltyGame({ level, back, patch, save, onNext, isLastLevel, onReplayReset }: {
  level: number; back: () => void; patch: (p: any) => void;
  onNext: () => void; isLastLevel?: boolean; onReplayReset: () => void;
  save: { coins: number; unlockedLevels: number[]; levelScores: Record<number, number> };
}) {
  const [goals, setGoals] = useState(0);
  const [shot, setShot] = useState(0);
  const [coins, setCoins] = useState(0);
  const [keeper, setKeeper] = useState<number | null>(null);
  const [flash, setFlash] = useState<'ok' | 'no' | null>(null);
  const [result, setResult] = useState<GameResult | null>(null);
  const [applyRewards, resetRewards] = useRunRewards(patch, save, level);

  const shoot = (corner: number) => {
    if (flash || result) return;
    const keeperPick = Math.floor(Math.random() * 4);
    setKeeper(keeperPick);
    setShot((s) => s + 1);
    if (keeperPick !== corner) {
      sfx.win(); setFlash('ok');
      const ng = goals + 1;
      setGoals(ng); setCoins((c) => c + 6);
      if (ng >= 5 || shot + 1 >= SHOTS) {
        setTimeout(() => {
          sfx.win();
          const stars = ng >= 6 ? 3 : ng >= 4 ? 2 : 1;
          setResult({ win: true, coins: coins + 6 + 20, stars, score: ng * 6 });
        }, 600);
        return;
      }
    } else {
      sfx.crash(); setFlash('no');
    }
    setTimeout(() => { setFlash(null); setKeeper(null); }, 700);
  };

  return (
    <div className="relative flex min-h-dvh flex-col items-center bg-gradient-to-b from-green-400 to-emerald-200 pt-4" dir="rtl">
      <BackButton onClick={() => back()} />
      <GameHud levelName="ستاره پنالتی" coins={coins} hearts={goals} paused={false} onPause={() => {}} />
      <div className="z-10 mt-2 rounded-3xl bg-white/90 px-6 py-2 text-center shadow">
        <p className="font-black text-slate-700">⚽ شوت {shot + 1} از {SHOTS} — یک گوشه را انتخاب کن! ({goals} گل)</p>
      </div>
      {/* goal */}
      <div className="relative z-10 mt-6 h-64 w-80 rounded-t-3xl border-8 border-b-0 border-white bg-emerald-400 shadow-xl" style={{ maxWidth: '92vw' }}>
        <div className={`absolute inset-x-8 top-6 flex h-40 justify-between text-5xl ${flash === 'no' ? 'opacity-100' : 'opacity-90'}`}>
          {keeper !== null && <span className="absolute text-6xl" style={{ left: `${keeper * 30 + 5}%`, top: '20%' }}>🤖</span>}
        </div>
      </div>
      {/* corner choices */}
      <div className="z-10 mt-6 grid grid-cols-4 gap-3">
        {CORNERS.map((c, i) => (
          <button key={c} onClick={() => shoot(i)}
            className={`bouncy rounded-2xl bg-white p-3 text-4xl shadow-[0_5px_0_rgba(0,0,0,0.15)] ${
              flash === 'ok' && keeper !== null && keeper !== i ? 'ring-4 ring-green-500' : ''
            } ${flash === 'no' && keeper === i ? 'ring-4 ring-rose-500' : ''}`}>
            {c}
          </button>
        ))}
      </div>
      <div className="relative w-full">
        {result && (
          <div className="absolute inset-x-0 top-10 z-30 flex justify-center">
            <GameModal result={result} onReplay={() => applyRewards(result, () => { onReplayReset();
              resetRewards(); setResult(null); setGoals(0); setShot(0); setCoins(0); setKeeper(null); setFlash(null);
            })} onNext={() => applyRewards(result, onNext)}
            isLastLevel={isLastLevel}
            onMap={() => applyRewards(result, back)} />
          </div>
        )}
      </div>
    </div>
  );
}
