import { useEffect, useRef, useState } from 'react';
import { ChevronsLeft, ChevronsRight } from 'lucide-react';
import { BackButton } from '../components/Buttons';
import { GameModal, GameResult, GameHud, PauseOverlay } from './GameModal';
import { useRunRewards } from '../lib/runRewards';
import { sfx } from '../lib/audio';

const W = 360, H = 560, GOAL = 9900, KID_Y = 480; // ~45s

interface Obj { x: number; y: number; kind: 'balloon' | 'coin' | 'bird'; hit?: boolean; }

// Level 24 — Carnival Dash: pop balloons & grab coins, dodge birds
export function CarnivalGame({ level, back, patch, save }: {
  level: number; back: () => void; patch: (p: any) => void;
  save: { coins: number; unlockedLevels: number[]; levelScores: Record<number, number> };
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [coins, setCoins] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [paused, setPaused] = useState(false);
  const [result, setResult] = useState<GameResult | null>(null);
  const pauseRef = useRef(false);
  const s = useRef({ x: W / 2, target: W / 2, coins: 0, objs: [] as Obj[], dist: 0, sent: false });

  const [applyRewards, resetRewards] = useRunRewards(patch, save, level);

  useEffect(() => {
    const st = s.current;
    st.x = W / 2; st.target = W / 2; st.coins = 0; st.objs = []; st.dist = 0; st.sent = false;
    setCoins(0); setHearts(3); setResult(null); setPaused(false); pauseRef.current = false;
    const c2d = canvasRef.current?.getContext('2d');
    if (!c2d) return;
    let raf = 0, last = performance.now(), spawn = 0;
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!pauseRef.current && !st.sent) {
        st.dist += dt * 260;
        st.x += (st.target - st.x) * Math.min(1, dt * 10);
        spawn += dt;
        if (spawn > 0.55) {
          spawn = 0;
          const r = Math.random();
          const kind: Obj['kind'] = r < 0.4 ? 'balloon' : r < 0.8 ? 'coin' : 'bird';
          st.objs.push({ x: 40 + Math.random() * (W - 80), y: -30, kind });
        }
        st.objs.forEach((o) => { o.y += dt * 280; });
        st.objs = st.objs.filter((o) => o.y < H + 40 && !o.hit);
        st.objs = st.objs.filter((o) => {
          if (Math.abs(o.y - KID_Y) < 45 && Math.abs(o.x - st.x) < 42) {
            if (o.kind === 'bird') {
              o.hit = true; sfx.crash();
              setHearts((h) => {
                const left = h - 1;
                if (left <= 0 && !st.sent) { st.sent = true; setTimeout(() => setResult({ win: false, coins: st.coins, stars: 0, score: Math.floor(st.dist) }), 400); }
                return left;
              });
              return false;
            }
            st.coins += o.kind === 'balloon' ? 2 : 1;
            setCoins(st.coins); sfx.coin();
            return false;
          }
          return true;
        });
        if (st.dist > GOAL && !st.sent) {
          st.sent = true; sfx.win();
          const stars = st.coins >= 30 ? 3 : st.coins >= 18 ? 2 : 1;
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
    <div className="relative flex min-h-dvh flex-col items-center bg-gradient-to-b from-fuchsia-400 via-pink-300 to-amber-200 pt-4" dir="rtl">
      <BackButton onClick={exitToMap} />
      <GameHud levelName="دویدن شهربازی" coins={coins} hearts={Math.max(0, hearts)} paused={paused} onPause={togglePause} />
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
            onReplay={() => applyRewards(result, () => { resetRewards(); setResult(null); setCoins(0); setHearts(3); })}
            onMap={() => applyRewards(result, exitToMap)}
          />
        )}
      </div>
      <div className="mt-5 mb-4 flex gap-16">
        <button onClick={() => steer(-50)} className="bouncy flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-b from-fuchsia-400 to-purple-600 text-white shadow-[0_6px_0_rgba(0,0,0,0.25)]" aria-label="چپ">
          <ChevronsLeft size={40} />
        </button>
        <button onClick={() => steer(50)} className="bouncy flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-b from-fuchsia-400 to-purple-600 text-white shadow-[0_6px_0_rgba(0,0,0,0.25)]" aria-label="راست">
          <ChevronsRight size={40} />
        </button>
      </div>
    </div>
  );
}

function draw(c: CanvasRenderingContext2D, st: { x: number; objs: Obj[]; dist: number }) {
  c.fillStyle = '#f0abfc'; c.fillRect(0, 0, W, H);
  // bunting flags
  c.fillStyle = '#f43f5e';
  for (let x = -((st.dist) % 45); x < W; x += 45) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 20, 0); c.lineTo(x + 10, 18); c.fill(); }
  c.font = '36px serif';
  st.objs.forEach((o) => c.fillText(o.kind === 'balloon' ? '🎈' : o.kind === 'coin' ? '🪙' : '🕊️', o.x - 18, o.y + 13));
  c.font = '48px serif';
  c.fillText('🤹', st.x - 24, KID_Y + 16);
}
