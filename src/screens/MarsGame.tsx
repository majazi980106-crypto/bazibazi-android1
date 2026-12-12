import { useEffect, useRef, useState } from 'react';
import { BackButton } from '../components/Buttons';
import { GameModal, GameResult, GameHud, PauseOverlay } from './GameModal';
import { useRunRewards } from '../lib/runRewards';
import { sfx } from '../lib/audio';

const W = 360, H = 560, GOAL = 12600, GROUND_Y = 440, ROVER_X = 70, SPEED = 270; // ~45s

interface Obj { x: number; kind: 'crater' | 'battery' | 'crystal'; y?: number; hit?: boolean; }

// Level 19 — Mars Rover Rescue: jump craters, collect crystals & batteries
export function MarsGame({ level, back, patch, save, onNext, isLastLevel, onReplayReset }: {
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
          st.vy += 1800 * dt;
          st.y += st.vy * dt;
          if (st.y >= GROUND_Y) { st.y = GROUND_Y; st.vy = 0; st.onGround = true; }
        }
        spawn += dt;
        if (spawn > 0.8) {
          spawn = 0;
          const r = Math.random();
          const kind: Obj['kind'] = r < 0.45 ? 'crater' : r < 0.8 ? 'crystal' : 'battery';
          st.objs.push({ x: W + 30, kind, y: kind === 'crater' ? 0 : GROUND_Y - 90 - Math.random() * 50 });
        }
        st.objs.forEach((o) => { o.x -= dt * SPEED; });
        st.objs = st.objs.filter((o) => o.x > -50 && !o.hit);

        st.objs = st.objs.filter((o) => {
          if (o.kind === 'crater') {
            if (Math.abs(o.x - ROVER_X) < 34 && st.y > GROUND_Y - 48) {
              o.hit = true; sfx.crash();
              setHearts((h) => {
                const left = h - 1;
                if (left <= 0 && !st.sent) { st.sent = true; setTimeout(() => setResult({ win: false, coins: st.coins, stars: 0, score: Math.floor(st.dist) }), 400); }
                return left;
              });
              return false;
            }
            return true;
          }
          if (Math.abs(o.x - ROVER_X) < 34 && Math.abs((o.y ?? 0) - (st.y - 40)) < 55) {
            st.coins += o.kind === 'battery' ? 5 : 1;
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
    st.onGround = false; st.vy = -740; sfx.jump();
  };
  const togglePause = () => { if (!result) { pauseRef.current = !pauseRef.current; setPaused(pauseRef.current); } };
  const exitToMap = () => { pauseRef.current = true; back(); };

  return (
    <div className="relative flex min-h-dvh flex-col items-center bg-gradient-to-b from-red-400 to-amber-300 pt-4" dir="rtl">
      <BackButton onClick={exitToMap} />
      <GameHud levelName="کاوشگر مریخ" coins={coins} hearts={Math.max(0, hearts)} paused={paused} onPause={togglePause} />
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
        className="bouncy mt-5 mb-4 flex h-20 w-44 items-center justify-center rounded-full bg-gradient-to-b from-red-500 to-rose-700 text-xl font-black text-white shadow-[0_6px_0_rgba(0,0,0,0.25)]"
        aria-label="پرش"
      >
        پرش!
      </button>
    </div>
  );
}

function draw(c: CanvasRenderingContext2D, st: { y: number; objs: Obj[]; dist: number }) {
  // dusty red sky
  c.fillStyle = '#fdba74'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#ea580c';
  for (let x = -((st.dist * 0.3) % 180); x < W; x += 180) {
    c.beginPath(); c.arc(x + 90, GROUND_Y, 80, Math.PI, 0); c.fill();
  }
  // dunes
  c.fillStyle = '#c2410c'; c.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  c.fillStyle = '#9a3412'; c.fillRect(0, GROUND_Y, W, 10);
  c.fillStyle = '#7c2d12';
  for (let x = -((st.dist) % 55); x < W; x += 55) c.fillRect(x, GROUND_Y + 40, 26, 5);
  // objects
  st.objs.forEach((o) => {
    if (o.kind === 'crater') {
      c.fillStyle = '#7c2d12';
      c.beginPath(); c.ellipse(o.x, GROUND_Y + 4, 24, 9, 0, 0, Math.PI * 2); c.fill();
    } else {
      c.font = '34px serif';
      c.fillText(o.kind === 'battery' ? '🔋' : '💎', o.x - 17, (o.y ?? 0) + 30);
    }
  });
  c.font = '50px serif';
  c.fillText('🛻', ROVER_X - 25, st.y + 14);
}
