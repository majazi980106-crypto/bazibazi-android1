import { useEffect, useRef, useState } from 'react';
import { ChevronsLeft, ChevronsRight } from 'lucide-react';
import { BackButton } from '../components/Buttons';
import { GameModal, GameResult, GameHud, PauseOverlay } from './GameModal';
import { useRunRewards } from '../lib/runRewards';
import { sfx } from '../lib/audio';

const W = 360, H = 560, GOAL_SECONDS = 45, SUNSET_SECONDS = 60;

// Level 10 — Happy Farm: herd wandering sheep into the barn before sunset
export function FarmGame({ level, back, patch, save, onNext, isLastLevel, onReplayReset }: {
  level: number; back: () => void; patch: (p: any) => void;
  onNext: () => void; isLastLevel?: boolean; onReplayReset: () => void;
  save: { coins: number; unlockedLevels: number[]; levelScores: Record<number, number> };
}) {
  const [coins, setCoins] = useState(0);
  const [timeLeft, setTimeLeft] = useState(GOAL_SECONDS);
  const [sheepIn, setSheepIn] = useState(0);
  const [result, setResult] = useState<GameResult | null>(null);
  const [applyRewards, resetRewards] = useRunRewards(patch, save, level);
  const sheepRef = useRef([
    { x: 250, y: 480, dx: 1, dy: 0 },
    { x: 150, y: 470, dx: -1, dy: 0 },
    { x: 300, y: 460, dx: 1, dy: 0 },
    { x: 90, y: 480, dx: -1, dy: 0 },
  ]);
  const posRef = useRef({ x: 180, y: 300 });

  useEffect(() => {
    sheepRef.current = [
      { x: 250, y: 480, dx: 1, dy: 0 }, { x: 150, y: 470, dx: -1, dy: 0 },
      { x: 300, y: 460, dx: 1, dy: 0 }, { x: 90, y: 480, dx: -1, dy: 0 },
    ];
    setCoins(0); setSheepIn(0); setTimeLeft(GOAL_SECONDS); setResult(null);
    if (!result) return;
  }, []);

  useEffect(() => {
    if (result) return;
    const iv = setInterval(() => {
      setTimeLeft((t) => {
        // sheep wander
        const flock = sheepRef.current;
        flock.forEach((sh) => {
          sh.x += sh.dx * 1.2; sh.y += sh.dy * 1.2;
          if (sh.x < 40 || sh.x > 320) sh.dx *= -1;
          if (sh.y < 420 || sh.y > 500) sh.dy *= -1;
          if (Math.random() < 0.02) { sh.dx = Math.random() < 0.5 ? 1 : -1; sh.dy = Math.random() < 0.5 ? 1 : -1; }
        });
        if (t <= 1) {
          sfx.win();
          const stars = sheepInRef.current >= 4 ? 3 : sheepInRef.current >= 2 ? 2 : 1;
          setTimeout(() => setResult({ win: true, coins: sheepInRef.current * 10 + 10, stars, score: sheepInRef.current * 10 }), 100);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(iv);
  }, [result]);

  const sheepInRef = useRef(0);
  useEffect(() => { sheepInRef.current = sheepIn; }, [sheepIn]);

  const move = (dx: -1 | 1) => {
    posRef.current.x = Math.max(20, Math.min(340, posRef.current.x + dx * 30));
    // herd: sheep near the player are pushed toward the barn
    const flock = sheepRef.current;
    const barnX = 180, barnY = 470;
    flock.forEach((sh) => {
      const near = Math.abs(sh.x - posRef.current.x) < 60 && Math.abs(sh.y - posRef.current.y) < 80;
      if (near) {
        sh.x += (barnX - sh.x) * 0.4; sh.y += (barnY - sh.y) * 0.4;
        if (Math.abs(sh.x - barnX) < 25 && Math.abs(sh.y - barnY) < 30 && !sh.dx) return;
      }
    });
    // count penned sheep
    const inside = flock.filter((sh) => Math.abs(sh.x - barnX) < 30 && Math.abs(sh.y - barnY) < 35).length;
    if (inside > sheepInRef.current) {
      setSheepIn(inside); sfx.coin();
      setCoins((c) => c + (inside - sheepInRef.current) * 10);
      sheepInRef.current = inside;
    }
  };

  const exitToMap = () => back();

  return (
    <div className="relative flex min-h-dvh flex-col items-center bg-gradient-to-b from-amber-300 via-orange-200 to-rose-200 pt-4" dir="rtl">
      <BackButton onClick={exitToMap} />
      <GameHud levelName="مزرعه شاد" coins={coins} hearts={sheepIn} paused={false} onPause={() => {}} />
      <div className="z-10 mt-2 rounded-full bg-white/90 px-5 py-1.5 font-black text-orange-700">
        ⏰ {timeLeft} ثانیه — گوسفندها را پیش غروب ببر داخل!
      </div>
      <div className="relative mt-3 w-[340px] h-[400px] rounded-3xl shadow-xl overflow-hidden" style={{ maxWidth: '92vw', background: 'linear-gradient(#86efac 0%, #4ade80 55%, #facc15 100%)' }}>
        {/* barn */}
        <div className="absolute left-1/2 -translate-x-1/2 bottom-2 text-6xl">🏚️</div>
        {/* sheep */}
        {sheepRef.current.map((sh, i) => (
          <div key={i} className="absolute text-4xl" style={{ left: sh.x, top: sh.y - 30 }}>🐑</div>
        ))}
        {/* shepherd */}
        <div className="absolute text-4xl" style={{ left: posRef.current.x, top: posRef.current.y - 30 }}>🧑‍🌾</div>
        {result && (
          <div className="absolute inset-0 z-30">
            <GameModal
              result={result}
              onReplay={() => applyRewards(result, () => { onReplayReset(); resetRewards(); setResult(null); setSheepIn(0); setCoins(0); setTimeLeft(GOAL_SECONDS); sheepInRef.current = 0; })}
              onNext={() => applyRewards(result, onNext)}
            isLastLevel={isLastLevel}
            onMap={() => applyRewards(result, exitToMap)}
            />
          </div>
        )}
      </div>
      <div className="mt-5 mb-4 flex gap-16">
        <button onClick={() => move(-1)} className="bouncy flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-b from-amber-400 to-orange-500 text-white shadow-[0_6px_0_rgba(0,0,0,0.25)]" aria-label="چپ">
          <ChevronsLeft size={40} />
        </button>
        <button onClick={() => move(1)} className="bouncy flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-b from-amber-400 to-orange-500 text-white shadow-[0_6px_0_rgba(0,0,0,0.25)]" aria-label="راست">
          <ChevronsRight size={40} />
        </button>
      </div>
    </div>
  );
}
