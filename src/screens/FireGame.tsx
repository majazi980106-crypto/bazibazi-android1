import { useEffect, useRef, useState } from 'react';
import { ChevronsLeft, ChevronsRight } from 'lucide-react';
import { BackButton } from '../components/Buttons';
import { GameModal, GameResult, GameHud, PauseOverlay } from './GameModal';
import { useRunRewards } from '../lib/runRewards';
import { sfx } from '../lib/audio';

const W = 360, H = 560, GOAL = 9900, TRUCK_Y = 460; // ~45s

interface Obj { x: number; lane: number; kind: 'flame' | 'car'; hit?: boolean; }
const LANES = [70, 180, 290];

// Level 12 — Fire Hero: steer the fire truck, spray flames, dodge cars
export function FireGame({ level, back, patch, save, onNext, isLastLevel, onReplayReset }: {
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
  const s = useRef({ x: 180, target: 180, coins: 0, objs: [] as Obj[], dist: 0, sent: false, spray: 0 });

  const [applyRewards, resetRewards] = useRunRewards(patch, save, level);

  useEffect(() => {
    const st = s.current;
    st.x = 180; st.target = 180; st.coins = 0; st.objs = []; st.dist = 0; st.sent = false; st.spray = 0;
    setCoins(0); setHearts(3); setResult(null); setPaused(false); pauseRef.current = false;
    const c2d = canvasRef.current?.getContext('2d');
    if (!c2d) return;

    let raf = 0, last = performance.now(), spawn = 0;
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!pauseRef.current && !st.sent) {
        st.dist += dt * 240;
        st.x += (st.target - st.x) * Math.min(1, dt * 10);
        st.spray = Math.max(0, st.spray - dt);
        spawn += dt;
        if (spawn > 0.75) {
          spawn = 0;
          const lane = Math.floor(Math.random() * 3);
          st.objs.push({ x: LANES[lane], lane, kind: Math.random() < 0.55 ? 'flame' : 'car' });
        }
        st.objs.forEach((o) => { o.x += 0; o.lane = o.lane; (o as any).y = ((o as any).y ?? -40) + dt * 260; });
        st.objs = st.objs.filter((o) => ((o as any).y ?? 0) < H + 40 && !o.hit);

        st.objs = st.objs.filter((o) => {
          const y = (o as any).y;
          if (o.kind === 'flame' && st.spray > 0 && Math.abs(y - TRUCK_Y - 120) < 140 && Math.abs(o.x - st.x) < 40) {
            st.coins++; setCoins(st.coins); sfx.coin();
            return false;
          }
          if (Math.abs(y - TRUCK_Y) < 60 && Math.abs(o.x - st.x) < 38) {
            if (o.kind === 'flame') {
              // touching flames hurts
              o.hit = true; sfx.crash();
              setHearts((h) => {
                const left = h - 1;
                if (left <= 0 && !st.sent) {
                  st.sent = true;
                  setTimeout(() => setResult({ win: false, coins: st.coins, stars: 0, score: Math.floor(st.dist) }), 400);
                }
                return left;
              });
              return false;
            }
            o.hit = true; sfx.crash();
            setHearts((h) => {
              const left = h - 1;
              if (left <= 0 && !st.sent) {
                st.sent = true;
                setTimeout(() => setResult({ win: false, coins: st.coins, stars: 0, score: Math.floor(st.dist) }), 400);
              }
              return left;
            });
            return false;
          }
          return true;
        });
        if (st.dist > GOAL && !st.sent) {
          st.sent = true; sfx.win();
          const stars = st.coins >= 14 ? 3 : st.coins >= 8 ? 2 : 1;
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

  const spray = () => {
    const st = s.current;
    if (st.sent || pauseRef.current) return;
    st.spray = 0.35; sfx.jump();
  };

  const togglePause = () => { if (!result) { pauseRef.current = !pauseRef.current; setPaused(pauseRef.current); } };
  const exitToMap = () => { pauseRef.current = true; back(); };

  return (
    <div className="relative flex min-h-dvh flex-col items-center bg-gradient-to-b from-red-300 to-amber-200 pt-4" dir="rtl">
      <BackButton onClick={exitToMap} />
      <GameHud levelName="آتش‌نشان قهرمان" coins={coins} hearts={Math.max(0, hearts)} paused={paused} onPause={togglePause} />
      <div className="relative mt-3">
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
      <div className="mt-5 mb-4 flex items-center gap-8">
        <button onClick={() => steer(-50)} className="bouncy flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-b from-red-400 to-red-600 text-white shadow-[0_6px_0_rgba(0,0,0,0.25)]" aria-label="چپ">
          <ChevronsLeft size={40} />
        </button>
        <button onTouchStart={(e) => { e.preventDefault(); spray(); }} onClick={spray}
          className="bouncy flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-b from-sky-400 to-blue-600 text-4xl text-white shadow-[0_6px_0_rgba(0,0,0,0.25)]" aria-label="آب">
          💦
        </button>
        <button onClick={() => steer(50)} className="bouncy flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-b from-red-400 to-red-600 text-white shadow-[0_6px_0_rgba(0,0,0,0.25)]" aria-label="راست">
          <ChevronsRight size={40} />
        </button>
      </div>
    </div>
  );
}

function draw(c: CanvasRenderingContext2D, st: { x: number; objs: Obj[]; dist: number; spray: number }) {
  // road
  c.fillStyle = '#4b5563'; c.fillRect(0, 0, W, H);
  c.strokeStyle = '#fbbf24'; c.lineWidth = 5; c.setLineDash([28, 22]);
  [125, 235].forEach((x) => { c.beginPath(); c.moveTo(x, (st.dist % 50) - 50); c.lineTo(x, H); c.stroke(); });
  c.setLineDash([]);
  c.fillStyle = '#4ade80'; c.fillRect(0, 0, 14, H); c.fillRect(W - 14, 0, 14, H);
  // objects
  st.objs.forEach((o) => {
    const y = (o as any).y;
    if (o.kind === 'flame') {
      c.font = '38px serif';
      c.fillText('🔥', o.x - 19, y + 14);
    } else {
      c.font = '38px serif';
      c.fillText('🚗', o.x - 19, y + 14);
    }
  });
  // water spray
  if (st.spray > 0) {
    c.fillStyle = 'rgba(56,189,248,0.7)';
    c.beginPath();
    c.moveTo(st.x, TRUCK_Y - 20);
    c.lineTo(st.x - 25, TRUCK_Y - 170);
    c.lineTo(st.x + 25, TRUCK_Y - 170);
    c.closePath();
    c.fill();
  }
  // truck
  c.font = '50px serif';
  c.fillText('🚒', st.x - 25, TRUCK_Y + 16);
}
