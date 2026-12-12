import { useEffect, useRef, useState } from 'react';
import { ChevronsDown, ChevronsUp } from 'lucide-react';
import { BackButton } from '../components/Buttons';
import { GameModal, GameResult, GameHud, PauseOverlay } from './GameModal';
import { useRunRewards } from '../lib/runRewards';
import { sfx } from '../lib/audio';

const W = 360, H = 560, GOAL = 9900, BEE_X = 80;

interface Obj { x: number; y: number; hit?: boolean; }

// Level 20 — Busy Honeybee: collect pollen from flowers, dodge wasps, reach the hive
export function BeeGame({ level, back, patch, save, onNext, isLastLevel, onReplayReset }: {
  level: number; back: () => void; patch: (p: any) => void;
  onNext: () => void; isLastLevel?: boolean; onReplayReset: () => void;
  save: { coins: number; unlockedLevels: number[]; levelScores: Record<number, number> };
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [coins, setCoins] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [paused, setPaused] = useState(false);
  const [result, setResult] = useState<GameResult | null>(null);
  const pauseRef = useRef(false);
  const s = useRef({ y: H / 2, target: H / 2, coins: 0, flowers: [] as Obj[], wasps: [] as Obj[], dist: 0, sent: false });

  const [applyRewards, resetRewards] = useRunRewards(patch, save, level);

  useEffect(() => {
    const st = s.current;
    st.y = H / 2; st.target = H / 2; st.coins = 0; st.flowers = []; st.wasps = []; st.dist = 0; st.sent = false;
    setCoins(0); setHearts(3); setResult(null); setPaused(false); pauseRef.current = false;
    const c2d = canvasRef.current?.getContext('2d');
    if (!c2d) return;
    let raf = 0, last = performance.now(), spawn = 0;
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!pauseRef.current && !st.sent) {
        st.dist += dt * 220;
        st.y += (st.target - st.y) * Math.min(1, dt * 8);
        spawn += dt;
        if (spawn > 0.55) {
          spawn = 0;
          const y = 50 + Math.random() * (H - 100);
          (Math.random() < 0.6 ? st.flowers : st.wasps).push({ x: W + 30, y });
        }
        const move = (o: Obj) => { o.x -= dt * 230; };
        st.flowers.forEach(move); st.wasps.forEach(move);
        st.flowers = st.flowers.filter((o) => o.x > -40 && !o.hit);
        st.wasps = st.wasps.filter((o) => o.x > -40 && !o.hit);
        st.flowers = st.flowers.filter((o) => {
          if (Math.abs(o.x - BEE_X) < 40 && Math.abs(o.y - st.y) < 40) { st.coins++; setCoins(st.coins); sfx.coin(); return false; }
          return true;
        });
        for (const o of st.wasps) {
          if (!o.hit && Math.abs(o.x - BEE_X) < 36 && Math.abs(o.y - st.y) < 34) {
            o.hit = true; sfx.crash();
            setHearts((h) => {
              const left = h - 1;
              if (left <= 0 && !st.sent) { st.sent = true; setTimeout(() => setResult({ win: false, coins: st.coins, stars: 0, score: Math.floor(st.dist) }), 400); }
              return left;
            });
          }
        }
        if (st.dist > GOAL && !st.sent) {
          st.sent = true; sfx.win();
          const stars = st.coins >= 25 ? 3 : st.coins >= 14 ? 2 : 1;
          setTimeout(() => setResult({ win: true, coins: st.coins + 20, stars, score: Math.floor(st.dist) }), 400);
        }
      }
      draw(c2d, st);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const onHide = () => { if (document.hidden) { pauseRef.current = true; setPaused(true); } };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, []);

  const steer = (dy: number) => {
    const st = s.current;
    if (st.sent || pauseRef.current) return;
    st.target = Math.max(40, Math.min(H - 40, st.target + dy));
  };
  const togglePause = () => { if (!result) { pauseRef.current = !pauseRef.current; setPaused(pauseRef.current); } };
  const exitToMap = () => { pauseRef.current = true; back(); };

  return (
    <div className="relative flex min-h-dvh flex-col items-center bg-gradient-to-b from-amber-300 to-lime-200 pt-4" dir="rtl">
      <BackButton onClick={exitToMap} />
      <GameHud levelName="زنبور طلایی" coins={coins} hearts={Math.max(0, hearts)} paused={paused} onPause={togglePause} />
      <div className="relative mt-3"
        onPointerMove={(e) => {
          if (e.buttons === 0 && e.pointerType === 'mouse') return;
          const rect = (e.target as HTMLCanvasElement).getBoundingClientRect();
          s.current.target = ((e.clientY - rect.top) / rect.height) * H;
        }}>
        <canvas ref={canvasRef} width={W} height={H} className="rounded-3xl shadow-xl" style={{ maxWidth: '92vw' }} />
        {paused && !result && <PauseOverlay onResume={togglePause} onExit={exitToMap} />}
        {result && (
          <GameModal
            result={result}
            onReplay={() => applyRewards(result, () => { onReplayReset(); resetRewards(); setResult(null); setCoins(0); setHearts(3); })}
            onNext={() => applyRewards(result, onNext)}
            isLastLevel={isLastLevel}
            onMap={() => applyRewards(result, exitToMap)}
          />
        )}
      </div>
      <div className="mt-5 mb-4 flex gap-16">
        <button onClick={() => steer(-60)} className="bouncy flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-b from-amber-400 to-yellow-600 text-white shadow-[0_6px_0_rgba(0,0,0,0.25)]" aria-label="بالا">
          <ChevronsUp size={40} />
        </button>
        <button onClick={() => steer(60)} className="bouncy flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-b from-amber-400 to-yellow-600 text-white shadow-[0_6px_0_rgba(0,0,0,0.25)]" aria-label="پایین">
          <ChevronsDown size={40} />
        </button>
      </div>
    </div>
  );
}

function draw(c: CanvasRenderingContext2D, st: { y: number; flowers: Obj[]; wasps: Obj[]; dist: number }) {
  c.fillStyle = '#fef9c3'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#4ade80'; c.fillRect(0, H - 50, W, 50);
  // hive in the corner
  c.font = '40px serif';
  c.fillText('🍯', W - 50, 50);
  c.font = '36px serif';
  st.flowers.forEach((o) => c.fillText('🌸', o.x - 18, o.y + 13));
  st.wasps.forEach((o) => c.fillText('🐝', o.x - 18, o.y + 13));
  c.font = '46px serif';
  c.fillText('🐝', BEE_X - 23, st.y + 16);
}
