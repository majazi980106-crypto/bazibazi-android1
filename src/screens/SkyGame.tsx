import { useEffect, useRef, useState } from 'react';
import { BackButton } from '../components/Buttons';
import { GameModal, GameResult, GameHud, PauseOverlay } from './GameModal';
import { useRunRewards } from '../lib/runRewards';
import { sfx } from '../lib/audio';

const W = 360, H = 560, GOAL = 9900; // ~45s

interface Obj { x: number; y: number; hit?: boolean; }

// Level 3 — Sky Aviator: hold to rise, release to glide; collect stars, avoid storm clouds
export function SkyGame({ level, back, patch, save, onNext, isLastLevel, onReplayReset }: {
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
  const thrust = useRef(false);
  const s = useRef({ y: H / 2, vy: 0, coins: 0, stars: [] as Obj[], clouds: [] as Obj[], dist: 0, sent: false });

  const [applyRewards, resetRewards] = useRunRewards(patch, save, level);

  useEffect(() => {
    const st = s.current;
    st.y = H / 2; st.vy = 0; st.coins = 0; st.stars = []; st.clouds = []; st.dist = 0; st.sent = false;
    setCoins(0); setHearts(3); setResult(null); setPaused(false); pauseRef.current = false;
    const c2d = canvasRef.current?.getContext('2d');
    if (!c2d) return;

    let raf = 0, last = performance.now(), spawn = 0;
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!pauseRef.current && !st.sent) {
        st.dist += dt * 220;
        st.vy += (thrust.current ? -900 : 1300) * dt;
        st.y = Math.max(40, Math.min(H - 40, st.y + st.vy * dt));
        spawn += dt;
        if (spawn > 0.6) {
          spawn = 0;
          const y = 60 + Math.random() * (H - 120);
          if (Math.random() < 0.65) st.stars.push({ x: W + 30, y });
          else st.clouds.push({ x: W + 30, y });
        }
        const move = (o: Obj) => { o.x -= dt * 220; };
        st.stars.forEach(move); st.clouds.forEach(move);
        st.stars = st.stars.filter((o) => o.x > -40 && !o.hit);
        st.clouds = st.clouds.filter((o) => o.x > -40 && !o.hit);

        st.stars = st.stars.filter((o) => {
          if (Math.abs(o.x - 80) < 40 && Math.abs(o.y - st.y) < 40) { st.coins++; setCoins(st.coins); sfx.coin(); return false; }
          return true;
        });
        for (const o of st.clouds) {
          if (!o.hit && Math.abs(o.x - 80) < 38 && Math.abs(o.y - st.y) < 38) {
            o.hit = true; sfx.crash();
            setHearts((h) => {
              const left = h - 1;
              if (left <= 0 && !st.sent) {
                st.sent = true;
                setTimeout(() => setResult({ win: false, coins: st.coins, stars: 0, score: Math.floor(st.dist) }), 400);
              }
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

  const togglePause = () => { if (!result) { pauseRef.current = !pauseRef.current; setPaused(pauseRef.current); } };
  const exitToMap = () => { pauseRef.current = true; back(); };

  return (
    <div className="relative flex min-h-dvh flex-col items-center bg-gradient-to-b from-sky-300 to-indigo-200 pt-4" dir="rtl">
      <BackButton onClick={exitToMap} />
      <GameHud levelName="خلبان آسمان" coins={coins} hearts={Math.max(0, hearts)} paused={paused} onPause={togglePause} />
      <div className="relative mt-3"
        onPointerDown={() => { thrust.current = true; }}
        onPointerUp={() => { thrust.current = false; }}
        onPointerLeave={() => { thrust.current = false; }}
      >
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
      <p className="mt-4 mb-4 rounded-full bg-white/80 px-5 py-2 font-black text-sky-700">انگشتت را نگه دار تا هواپیما بالا برود!</p>
    </div>
  );
}

function draw(c: CanvasRenderingContext2D, st: { y: number; stars: Obj[]; clouds: Obj[]; dist: number }) {
  c.fillStyle = '#7dd3fc'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#fde047'; c.beginPath(); c.arc(300, 70, 32, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.8)';
  for (let x = -((st.dist) % 120); x < W; x += 120) { c.beginPath(); c.arc(x, 500, 18, 0, Math.PI * 2); c.fill(); }
  c.font = '38px serif';
  st.stars.forEach((o) => c.fillText('⭐', o.x - 19, o.y + 14));
  st.clouds.forEach((o) => c.fillText('⛈️', o.x - 19, o.y + 14));
  c.font = '46px serif';
  c.fillText('✈️', 55, st.y + 16);
}
