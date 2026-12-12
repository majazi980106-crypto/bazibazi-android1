import { useEffect, useRef, useState } from 'react';
import { BackButton } from '../components/Buttons';
import { GameModal, GameResult, GameHud, PauseOverlay } from './GameModal';
import { useRunRewards } from '../lib/runRewards';
import { sfx } from '../lib/audio';

const W = 360, H = 560;
const GROUND_Y = 440;
const PONY_X = 70;
const GOAL_DIST = 11700; // ~45s run
const SPEED = 260;

interface Obj { x: number; y: number; kind: 'fence' | 'carrot'; hit?: boolean; }

export function PonyGame({ level, back, patch, save, onNext, isLastLevel, onReplayReset }: {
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
  const s = useRef({ vy: 0, onGround: true, ponyY: GROUND_Y, coins: 0, objs: [] as Obj[], dead: false, won: false, dist: 0, sent: false });

  const [applyRewards, resetRewards] = useRunRewards(patch, save, level);

  useEffect(() => {
    const st = s.current;
    st.vy = 0; st.onGround = true; st.ponyY = GROUND_Y; st.coins = 0; st.objs = [];
    st.dead = false; st.won = false; st.dist = 0; st.sent = false;
    setCoins(0); setHearts(3); setResult(null); setPaused(false);
    pauseRef.current = false;
    const c2d = canvasRef.current?.getContext('2d');
    if (!c2d) return;

    let raf = 0, last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!pauseRef.current && !st.dead && !st.won) {
        st.dist += dt * SPEED;
        // physics
        if (!st.onGround) {
          st.vy += 1800 * dt;
          st.ponyY += st.vy * dt;
          if (st.ponyY >= GROUND_Y) { st.ponyY = GROUND_Y; st.vy = 0; st.onGround = true; }
        }
        // wide spacing: low spawn rate
        if (Math.random() < dt * 0.85) {
          const kind: 'fence' | 'carrot' = Math.random() < 0.5 ? 'fence' : 'carrot';
          st.objs.push({ x: W + 30, y: kind === 'fence' ? GROUND_Y : GROUND_Y - 60, kind });
        }
        st.objs.forEach((o) => { o.x -= dt * SPEED; });
        st.objs = st.objs.filter((o) => o.x > -50 && !o.hit);

        // collide / collect (forgiving hitbox)
        st.objs = st.objs.filter((o) => {
          const hit = Math.abs(o.x - PONY_X) < 30 && Math.abs(o.y - (st.ponyY - 26)) < 55;
          if (!hit) return true;
          if (o.kind === 'carrot') { st.coins++; setCoins(st.coins); sfx.coin(); return false; }
          o.hit = true;
          sfx.crash();
          setHearts((h) => {
            const left = h - 1;
            if (left <= 0 && !st.sent) {
              st.dead = true; st.sent = true;
              setTimeout(() => setResult({ win: false, coins: st.coins, stars: 0, score: Math.floor(st.dist) }), 400);
            }
            return left;
          });
          return false;
        });
        // fixed-distance finish; hearts are not required to win
        if (st.dist > GOAL_DIST && !st.sent) {
          st.won = true; st.sent = true; sfx.win();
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

  // pause when tab hidden
  useEffect(() => {
    const onHide = () => { if (document.hidden) { pauseRef.current = true; setPaused(true); } };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, []);

  const jump = () => {
    const st = s.current;
    if (st.dead || st.won || pauseRef.current || !st.onGround) return;
    st.onGround = false;
    st.vy = -700;
    sfx.jump();
  };

  const togglePause = () => {
    if (result) return;
    pauseRef.current = !pauseRef.current;
    setPaused(pauseRef.current);
  };

  const exitToMap = () => {
    pauseRef.current = true; // freeze loop; no rewards on quit
    back();
  };

  return (
    <div className="relative flex min-h-dvh flex-col items-center bg-gradient-to-b from-lime-300 to-emerald-200 pt-4" dir="rtl">
      <BackButton onClick={exitToMap} />
      <GameHud levelName="دویدم دومیدانی پونی" coins={coins} hearts={Math.max(0, hearts)} paused={paused} onPause={togglePause} />
      <div className="relative mt-3" onTouchStart={jump} onClick={jump}>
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
      <button
        onTouchStart={(e) => { e.preventDefault(); jump(); }}
        onClick={jump}
        className="bouncy mt-5 mb-4 flex h-20 w-44 items-center justify-center rounded-full bg-gradient-to-b from-rose-400 to-pink-500 text-xl font-black text-white shadow-[0_6px_0_rgba(0,0,0,0.25)]"
        aria-label="بپر"
      >
        بپر!
      </button>
    </div>
  );
}

function draw(c: CanvasRenderingContext2D, st: { ponyY: number; objs: Obj[]; dist: number }) {
  // sky
  c.fillStyle = '#7dd3fc'; c.fillRect(0, 0, W, H);
  // sun
  c.fillStyle = '#fde047'; c.beginPath(); c.arc(300, 70, 32, 0, Math.PI * 2); c.fill();
  // clouds
  c.fillStyle = 'rgba(255,255,255,0.9)';
  [[60, 90], [180, 60], [280, 130]].forEach(([x, y], i) => {
    c.beginPath(); c.arc(x + ((st.dist / 8) % (W + 120)) - 60, y, 20 + i * 4, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(x + 24 + ((st.dist / 8) % (W + 120)) - 60, y + 4, 16 + i * 3, 0, Math.PI * 2); c.fill();
  });
  // ground
  c.fillStyle = '#4ade80'; c.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  c.fillStyle = '#22c55e'; c.fillRect(0, GROUND_Y, W, 10);
  // scrolling grass ticks
  c.fillStyle = '#16a34a';
  for (let x = -((st.dist) % 40); x < W; x += 40) c.fillRect(x, GROUND_Y + 30, 18, 4);
  // flowers for color
  c.fillStyle = '#f472b6';
  for (let x = -((st.dist * 0.8) % 90); x < W; x += 90) { c.beginPath(); c.arc(x, GROUND_Y + 60, 6, 0, Math.PI * 2); c.fill(); }
  // fences & carrots
  st.objs.forEach((o) => {
    if (o.kind === 'fence') {
      c.fillStyle = '#a16207';
      c.fillRect(o.x - 6, GROUND_Y - 42, 8, 42);
      c.fillRect(o.x - 18, GROUND_Y - 34, 32, 7);
      c.fillRect(o.x - 18, GROUND_Y - 20, 32, 7);
    } else {
      c.fillStyle = '#f97316';
      c.save();
      c.translate(o.x, o.y);
      c.rotate(Math.PI / -8);
      c.fillRect(-5, -14, 10, 26);
      c.fillStyle = '#22c55e';
      c.fillRect(-8, -22, 16, 8);
      c.restore();
    }
  });
  // pony
  c.font = '52px serif';
  c.fillText('🦄', PONY_X - 22, st.ponyY + 16);
}
