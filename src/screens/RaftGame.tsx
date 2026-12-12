import { useEffect, useRef, useState } from 'react';
import { ChevronsLeft, ChevronsRight } from 'lucide-react';
import { BackButton } from '../components/Buttons';
import { GameModal, GameResult, GameHud, PauseOverlay } from './GameModal';
import { useRunRewards } from '../lib/runRewards';
import { sfx } from '../lib/audio';

const W = 360, H = 560, GOAL = 11700, RAFT_Y = 470; // ~45s

interface Obj { x: number; y: number; hit?: boolean; }

// Level 18 — River Raft Rush: steer the raft, dodge whirlpools, collect lilies
export function RaftGame({ level, back, patch, save, onNext, isLastLevel, onReplayReset }: {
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
  const s = useRef({ x: W / 2, target: W / 2, coins: 0, good: [] as Obj[], bad: [] as Obj[], dist: 0, sent: false });

  const [applyRewards, resetRewards] = useRunRewards(patch, save, level);

  useEffect(() => {
    const st = s.current;
    st.x = W / 2; st.target = W / 2; st.coins = 0; st.good = []; st.bad = []; st.dist = 0; st.sent = false;
    setCoins(0); setHearts(3); setResult(null); setPaused(false); pauseRef.current = false;
    const c2d = canvasRef.current?.getContext('2d');
    if (!c2d) return;
    let raf = 0, last = performance.now(), spawn = 0;
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!pauseRef.current && !st.sent) {
        st.dist += dt * 280;
        st.x += (st.target - st.x) * Math.min(1, dt * 10);
        spawn += dt;
        if (spawn > 0.6) {
          spawn = 0;
          const y = -30, x = 40 + Math.random() * (W - 80);
          (Math.random() < 0.5 ? st.good : st.bad).push({ x, y });
        }
        const move = (o: Obj) => { o.y += dt * 300; };
        st.good.forEach(move); st.bad.forEach(move);
        st.good = st.good.filter((o) => o.y < H + 40 && !o.hit);
        st.bad = st.bad.filter((o) => o.y < H + 40 && !o.hit);
        st.good = st.good.filter((o) => {
          if (Math.abs(o.y - RAFT_Y) < 42 && Math.abs(o.x - st.x) < 42) { st.coins++; setCoins(st.coins); sfx.coin(); return false; }
          return true;
        });
        for (const o of st.bad) {
          if (!o.hit && Math.abs(o.y - RAFT_Y) < 40 && Math.abs(o.x - st.x) < 38) {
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

  const steer = (dx: number) => {
    const st = s.current;
    if (st.sent || pauseRef.current) return;
    st.target = Math.max(30, Math.min(W - 30, st.target + dx));
  };
  const togglePause = () => { if (!result) { pauseRef.current = !pauseRef.current; setPaused(pauseRef.current); } };
  const exitToMap = () => { pauseRef.current = true; back(); };

  return (
    <div className="relative flex min-h-dvh flex-col items-center bg-gradient-to-b from-sky-400 to-teal-200 pt-4" dir="rtl">
      <BackButton onClick={exitToMap} />
      <GameHud levelName="قایق‌رانی خروشان" coins={coins} hearts={Math.max(0, hearts)} paused={paused} onPause={togglePause} />
      <div className="relative mt-3"
        onPointerMove={(e) => {
          if (e.buttons === 0 && e.pointerType === 'mouse') return;
          const rect = (e.target as HTMLCanvasElement).getBoundingClientRect();
          s.current.target = ((e.clientX - rect.left) / rect.width) * W;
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
        <button onClick={() => steer(-50)} className="bouncy flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-b from-sky-400 to-cyan-600 text-white shadow-[0_6px_0_rgba(0,0,0,0.25)]" aria-label="چپ">
          <ChevronsLeft size={40} />
        </button>
        <button onClick={() => steer(50)} className="bouncy flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-b from-sky-400 to-cyan-600 text-white shadow-[0_6px_0_rgba(0,0,0,0.25)]" aria-label="راست">
          <ChevronsRight size={40} />
        </button>
      </div>
    </div>
  );
}

function draw(c: CanvasRenderingContext2D, st: { x: number; good: Obj[]; bad: Obj[]; dist: number }) {
  c.fillStyle = '#0284c7'; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,255,255,0.35)';
  for (let x = -((st.dist * 2) % 60); x < W; x += 60) c.fillRect(x, 100, 20, 4);
  c.font = '36px serif';
  st.good.forEach((o) => c.fillText('🪷', o.x - 18, o.y + 13));
  st.bad.forEach((o) => c.fillText('🌀', o.x - 18, o.y + 13));
  c.font = '48px serif';
  c.fillText('🛶', st.x - 24, RAFT_Y + 16);
}
