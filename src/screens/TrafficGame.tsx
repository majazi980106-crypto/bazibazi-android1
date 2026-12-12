import { useEffect, useRef, useState } from 'react';
import { ChevronsLeft, ChevronsRight } from 'lucide-react';
import { BackButton } from '../components/Buttons';
import { GameModal, GameResult, GameHud, PauseOverlay } from './GameModal';
import { useRunRewards } from '../lib/runRewards';
import { sfx } from '../lib/audio';

const W = 360, H = 560;
const LANE_X = [70, 180, 290];
const CAR_W = 52, CAR_H = 84;
const GOAL_DIST = 9900; // ~45s run
const SPEED = 220;

interface Obj { x: number; y: number; hit?: boolean; }

export function TrafficGame({ level, back, patch, save, onNext, isLastLevel, onReplayReset }: {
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
  const s = useRef({ lane: 1, carX: LANE_X[1], coins: 0, cones: [] as Obj[], coinDots: [] as Obj[], dead: false, won: false, dist: 0, sent: false, slow: 0 });

  const [applyRewards, resetRewards] = useRunRewards(patch, save, level);

  useEffect(() => {
    const st = s.current;
    st.lane = 1; st.carX = LANE_X[1]; st.coins = 0; st.cones = []; st.coinDots = [];
    st.dead = false; st.won = false; st.dist = 0; st.sent = false; st.slow = 0;
    setCoins(0); setHearts(3); setResult(null); setPaused(false);
    pauseRef.current = false;
    const c2d = canvasRef.current?.getContext('2d');
    if (!c2d) return;

    let raf = 0, last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!pauseRef.current && !st.dead && !st.won) {
        // gentle speed, briefly slowed after a bump
        st.slow = Math.max(0, st.slow - dt);
        const speed = SPEED * (st.slow > 0 ? 0.5 : 1);
        st.dist += dt * speed;
        // generous spacing: lower spawn rates
        if (Math.random() < dt * 1.1) st.cones.push({ x: LANE_X[Math.floor(Math.random() * 3)], y: -40 });
        if (Math.random() < dt * 1.5) st.coinDots.push({ x: LANE_X[Math.floor(Math.random() * 3)], y: -30 });
        st.cones.forEach((o) => { o.y += dt * speed; });
        st.coinDots.forEach((o) => { o.y += dt * speed; });
        st.cones = st.cones.filter((o) => o.y < H + 50 && !o.hit);
        st.coinDots = st.coinDots.filter((o) => o.y < H + 50);

        // smooth lane change
        const target = LANE_X[st.lane];
        st.carX += (target - st.carX) * Math.min(1, dt * 12);

        const py = H - 130;
        for (const o of st.cones) {
          if (!o.hit && Math.abs(o.y - py) < 55 && Math.abs(o.x - st.carX) < 38) {
            o.hit = true;
            sfx.crash();
            st.slow = 1.2;
            setHearts((h) => {
              const left = h - 1;
              if (left <= 0 && !st.sent) {
                st.dead = true; st.sent = true;
                setTimeout(() => setResult({ win: false, coins: st.coins, stars: 0, score: Math.floor(st.dist) }), 400);
              }
              return left;
            });
          }
        }
        st.coinDots = st.coinDots.filter((o) => {
          if (Math.abs(o.y - py) < 55 && Math.abs(o.x - st.carX) < 45) {
            st.coins++; setCoins(st.coins); sfx.coin();
            return false;
          }
          return true;
        });
        // fixed-distance finish; hearts are not required to win
        if (st.dist > GOAL_DIST && !st.sent) {
          st.won = true; st.sent = true; sfx.win();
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

  // pause when tab hidden or navigating away
  useEffect(() => {
    const onHide = () => { if (document.hidden) { pauseRef.current = true; setPaused(true); } };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, []);

  const move = (dir: -1 | 1) => {
    const st = s.current;
    if (st.dead || st.won || pauseRef.current) return;
    st.lane = Math.max(0, Math.min(2, st.lane + dir));
    sfx.jump();
  };

  // swipe support on the canvas
  const touchX = useRef<number | null>(null);
  const onTouchStart = (e: React.TouchEvent) => { touchX.current = e.touches[0].clientX; };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    if (Math.abs(dx) > 30) move(dx > 0 ? 1 : -1); // RTL screen: swipe left = lane left
    touchX.current = null;
  };

  const togglePause = () => {
    if (result) return;
    pauseRef.current = !pauseRef.current;
    setPaused(pauseRef.current);
  };

  const exitToMap = () => {
    pauseRef.current = true; // freeze loop before leaving; no rewards on quit
    back();
  };

  return (
    <div className="relative flex min-h-dvh flex-col items-center bg-gradient-to-b from-sky-300 to-emerald-200 pt-4" dir="rtl">
      <BackButton onClick={exitToMap} />
      <GameHud levelName="قهرمان ترافیک" coins={coins} hearts={Math.max(0, hearts)} paused={paused} onPause={togglePause} />
      <div className="relative mt-3" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <canvas ref={canvasRef} width={W} height={H} className="rounded-3xl shadow-xl" style={{ maxWidth: '92vw' }} />
        {paused && !result && (
          <PauseOverlay
            onResume={togglePause}
            onExit={() => { applyRewards({ win: false, coins: 0, stars: 0 }, () => {}); exitToMap(); }}
          />
        )}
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
        <button onClick={() => move(-1)} className="bouncy flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-b from-sky-400 to-blue-500 text-white shadow-[0_6px_0_rgba(0,0,0,0.25)]" aria-label="چپ">
          <ChevronsLeft size={40} />
        </button>
        <button onClick={() => move(1)} className="bouncy flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-b from-sky-400 to-blue-500 text-white shadow-[0_6px_0_rgba(0,0,0,0.25)]" aria-label="راست">
          <ChevronsRight size={40} />
        </button>
      </div>
    </div>
  );
}

function draw(c: CanvasRenderingContext2D, st: { carX: number; cones: Obj[]; coinDots: Obj[]; dist: number }) {
  // road
  c.fillStyle = '#4b5563'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#374151';
  LANE_X.forEach((x) => c.fillRect(x - 44, 0, 88, H));
  // scrolling dashed lane lines
  c.strokeStyle = '#fbbf24'; c.lineWidth = 5; c.setLineDash([28, 22]);
  const off = (st.dist % 50);
  [125, 235].forEach((x) => { c.beginPath(); c.moveTo(x, off - 50); c.lineTo(x, H); c.stroke(); });
  c.setLineDash([]);
  // grass edges
  c.fillStyle = '#4ade80'; c.fillRect(0, 0, 14, H); c.fillRect(W - 14, 0, 14, H);
  // player car
  const py = H - 130;
  c.fillStyle = '#ef4444';
  roundRect(c, st.carX - CAR_W / 2, py - CAR_H / 2, CAR_W, CAR_H, 12); c.fill();
  c.fillStyle = '#fecaca';
  roundRect(c, st.carX - CAR_W / 2 + 8, py - 18, CAR_W - 16, 26, 6); c.fill();
  // cones (soft, rounded)
  st.cones.forEach((o) => {
    if (o.hit) return;
    c.fillStyle = '#fb923c';
    c.beginPath(); c.moveTo(o.x, o.y - 18); c.lineTo(o.x - 15, o.y + 14); c.lineTo(o.x + 15, o.y + 14); c.closePath(); c.fill();
    c.fillStyle = '#fed7aa';
    c.fillRect(o.x - 9, o.y - 2, 18, 5);
  });
  // coins
  st.coinDots.forEach((o) => {
    c.fillStyle = '#fbbf24'; c.beginPath(); c.arc(o.x, o.y, 13, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fde68a'; c.beginPath(); c.arc(o.x, o.y, 7, 0, Math.PI * 2); c.fill();
  });
}

function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
