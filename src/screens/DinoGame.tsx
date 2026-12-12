import { useEffect, useRef, useState } from 'react';
import { BackButton } from '../components/Buttons';
import { GameModal, GameResult, GameHud, PauseOverlay } from './GameModal';
import { useRunRewards } from '../lib/runRewards';
import { sfx } from '../lib/audio';

const W = 360, H = 560, GOAL = 12600, GROUND_Y = 440, DINO_X = 70, SPEED = 290; // ~45s

interface Obj { x: number; kind: 'rock' | 'egg' | 'coin'; hit?: boolean; }

// Level 14 — Dino Adventure: jump over lava rocks, collect golden eggs & coins
export function DinoGame({ level, back, patch, save, onNext, isLastLevel, onReplayReset }: {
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
  const s = useRef({ vy: 0, onGround: true, y: GROUND_Y, coins: 0, objs: [] as Obj[], dist: 0, sent: false });

  const [applyRewards, resetRewards] = useRunRewards(patch, save, level);

  useEffect(() => {
    const st = s.current;
    st.vy = 0; st.onGround = true; st.y = GROUND_Y; st.coins = 0; st.objs = []; st.dist = 0; st.sent = false;
    setCoins(0); setHearts(3); setResult(null); setPaused(false); pauseRef.current = false;
    const c2d = canvasRef.current?.getContext('2d');
    if (!c2d) return;

    let raf = 0, last = performance.now(), spawn = 0;
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!pauseRef.current && !st.sent) {
        st.dist += dt * SPEED;
        if (!st.onGround) {
          st.vy += 1900 * dt;
          st.y += st.vy * dt;
          if (st.y >= GROUND_Y) { st.y = GROUND_Y; st.vy = 0; st.onGround = true; }
        }
        spawn += dt;
        if (spawn > 0.8) {
          spawn = 0;
          const r = Math.random();
          const kind: Obj['kind'] = r < 0.45 ? 'rock' : r < 0.8 ? 'coin' : 'egg';
          st.objs.push({ x: W + 30, kind, y: kind === 'rock' ? 0 : -70 - Math.random() * 60 } as any);
        }
        st.objs.forEach((o: any) => { o.x -= dt * SPEED; });
        st.objs = st.objs.filter((o: any) => o.x > -50 && !o.hit);

        st.objs = st.objs.filter((o: any) => {
          const near = Math.abs(o.x - DINO_X) < 34;
          if (o.kind === 'rock') {
            if (near && st.y > GROUND_Y - 50) {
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
          }
          if (near && Math.abs((o.y ?? GROUND_Y - 80) - (st.y - 40)) < 55) {
            st.coins += o.kind === 'egg' ? 5 : 1;
            setCoins(st.coins); sfx.coin();
            return false;
          }
          return true;
        });
        if (st.dist > GOAL && !st.sent) {
          st.sent = true; sfx.win();
          const stars = st.coins >= 20 ? 3 : st.coins >= 10 ? 2 : 1;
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

  const jump = () => {
    const st = s.current;
    if (st.sent || pauseRef.current || !st.onGround) return;
    st.onGround = false; st.vy = -760; sfx.jump();
  };

  const togglePause = () => { if (!result) { pauseRef.current = !pauseRef.current; setPaused(pauseRef.current); } };
  const exitToMap = () => { pauseRef.current = true; back(); };

  return (
    <div className="relative flex min-h-dvh flex-col items-center bg-gradient-to-b from-stone-400 to-orange-200 pt-4" dir="rtl">
      <BackButton onClick={exitToMap} />
      <GameHud levelName="ماجراجویی دایناسور" coins={coins} hearts={Math.max(0, hearts)} paused={paused} onPause={togglePause} />
      <div className="relative mt-3" onClick={jump} onTouchStart={jump}>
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
      <button
        onTouchStart={(e) => { e.preventDefault(); jump(); }}
        onClick={jump}
        className="bouncy mt-5 mb-4 flex h-20 w-44 items-center justify-center rounded-full bg-gradient-to-b from-stone-500 to-stone-700 text-xl font-black text-white shadow-[0_6px_0_rgba(0,0,0,0.25)]"
        aria-label="بپر"
      >
        بپر!
      </button>
    </div>
  );
}

function draw(c: CanvasRenderingContext2D, st: { y: number; objs: any[]; dist: number }) {
  // dusky volcano sky
  c.fillStyle = '#fca5a5'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#ef4444';
  c.beginPath(); c.moveTo(250, 200); c.lineTo(320, 80); c.lineTo(360, 200); c.fill();
  c.fillStyle = '#fbbf24';
  c.beginPath(); c.moveTo(305, 92); c.lineTo(320, 80); c.lineTo(335, 92); c.fill();
  // ground
  c.fillStyle = '#a8a29e'; c.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  c.fillStyle = '#78716c'; c.fillRect(0, GROUND_Y, W, 10);
  c.fillStyle = '#57534e';
  for (let x = -((st.dist) % 50); x < W; x += 50) c.fillRect(x, GROUND_Y + 40, 24, 5);
  // objects
  st.objs.forEach((o: any) => {
    if (o.kind === 'rock') {
      c.fillStyle = '#b91c1c';
      c.beginPath(); c.ellipse(o.x, GROUND_Y + 2, 20, 12, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#f97316';
      c.beginPath(); c.ellipse(o.x, GROUND_Y, 14, 6, 0, 0, Math.PI * 2); c.fill();
    } else {
      c.font = '34px serif';
      c.fillText(o.kind === 'egg' ? '🥚' : '🪙', o.x - 17, (o.y ?? GROUND_Y - 80) + 30);
    }
  });
  // dino
  c.font = '54px serif';
  c.fillText('🦕', DINO_X - 27, st.y + 16);
}
