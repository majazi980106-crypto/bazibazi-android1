import { useEffect, useRef, useState } from 'react';
import { BackButton } from '../components/Buttons';
import { GameModal, GameResult, GameHud, PauseOverlay } from './GameModal';
import { useRunRewards } from '../lib/runRewards';
import { sfx } from '../lib/audio';

const W = 360, H = 560, GOAL_SECONDS = 45, CASTLE_X = 60, CASTLE_Y = 400;

// Level 25 — Snowball Castle: tap penguins to defend the snow fort
export function SnowGame({ level, back, patch, save, onNext, isLastLevel, onReplayReset }: {
  level: number; back: () => void; patch: (p: any) => void;
  onNext: () => void; isLastLevel?: boolean; onReplayReset: () => void;
  save: { coins: number; unlockedLevels: number[]; levelScores: Record<number, number> };
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [coins, setCoins] = useState(0);
  const [hearts, setHearts] = useState(5);
  const [paused, setPaused] = useState(false);
  const [result, setResult] = useState<GameResult | null>(null);
  const pauseRef = useRef(false);
  const s = useRef({ penguins: [] as { x: number; y: number; id: number }[], snowballs: [] as { x: number; y: number; id: number }[], nextId: 0, coins: 0, dist: 0, sent: false });

  const [applyRewards, resetRewards] = useRunRewards(patch, save, level);

  useEffect(() => {
    const st = s.current;
    st.penguins = []; st.snowballs = []; st.nextId = 0; st.coins = 0; st.dist = 0; st.sent = false;
    setCoins(0); setHearts(5); setResult(null); setPaused(false); pauseRef.current = false;
    const c2d = canvasRef.current?.getContext('2d');
    if (!c2d) return;
    let raf = 0, last = performance.now(), spawn = 0, throwT = 0;
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!pauseRef.current && !st.sent) {
        st.dist += dt * 100;
        spawn += dt; throwT += dt;
        if (spawn > 1.4 && st.penguins.length < 5) {
          spawn = 0;
          st.penguins.push({ x: W + 20, y: 120 + Math.random() * 300, id: st.nextId++ });
        }
        st.penguins.forEach((p) => { p.x -= dt * 40; });
        st.penguins = st.penguins.filter((p) => p.x > -30);
        if (throwT > 1.6 && st.penguins.length) {
          throwT = 0;
          const p = st.penguins[Math.floor(Math.random() * st.penguins.length)];
          st.snowballs.push({ x: p.x, y: p.y, id: st.nextId++ });
        }
        st.snowballs.forEach((b) => { b.x -= dt * 160; });
        st.snowballs = st.snowballs.filter((b) => b.x > 30);
        for (const b of st.snowballs) {
          if (b.x < CASTLE_X + 40 && Math.abs(b.y - CASTLE_Y) < 60) {
            b.x = -999;
            sfx.crash();
            setHearts((h) => {
              const left = h - 1;
              if (left <= 0 && !st.sent) { st.sent = true; setTimeout(() => setResult({ win: false, coins: st.coins, stars: 0, score: st.coins }), 400); }
              return left;
            });
          }
        }
        if (st.dist > (GOAL_SECONDS * 100) && !st.sent) {
          st.sent = true; sfx.win();
          const stars = st.coins >= 20 ? 3 : st.coins >= 10 ? 2 : 1;
          setTimeout(() => setResult({ win: true, coins: st.coins + 20, stars, score: st.coins }), 400);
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

  const tapPenguin = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (result || pauseRef.current) return;
    const rect = (e.target as HTMLCanvasElement).getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const py = ((e.clientY - rect.top) / rect.height) * H;
    const st = s.current;
    const hit = st.penguins.find((p) => Math.abs(p.x - px) < 40 && Math.abs(p.y - py) < 40);
    if (hit) {
      st.penguins = st.penguins.filter((p) => p !== hit);
      st.coins += 2; setCoins(st.coins); sfx.coin();
    } else sfx.tap();
  };

  const togglePause = () => { if (!result) { pauseRef.current = !pauseRef.current; setPaused(pauseRef.current); } };
  const exitToMap = () => { pauseRef.current = true; back(); };

  return (
    <div className="relative flex min-h-dvh flex-col items-center bg-gradient-to-b from-sky-200 to-cyan-100 pt-4" dir="rtl">
      <BackButton onClick={exitToMap} />
      <GameHud levelName="قلعه برفی" coins={coins} hearts={Math.max(0, hearts)} paused={paused} onPause={togglePause} />
      <div className="relative mt-3">
        <canvas ref={canvasRef} width={W} height={H} className="rounded-3xl shadow-xl" style={{ maxWidth: '92vw' }} onPointerDown={tapPenguin} />
        {paused && !result && <PauseOverlay onResume={togglePause} onExit={exitToMap} />}
        {result && (
          <GameModal
            result={result}
            onReplay={() => applyRewards(result, () => { onReplayReset(); resetRewards(); setResult(null); setCoins(0); setHearts(5); s.current = { penguins: [], snowballs: [], nextId: 0, coins: 0, dist: 0, sent: false }; })}
            onNext={() => applyRewards(result, onNext)}
            isLastLevel={isLastLevel}
            onMap={() => applyRewards(result, exitToMap)}
          />
        )}
      </div>
      <p className="mt-4 mb-4 rounded-full bg-white/80 px-5 py-2 font-black text-sky-700">روی پنگوئن‌ها بزن تا قلعه را نجات بدهی!</p>
    </div>
  );
}

function draw(c: CanvasRenderingContext2D, st: { penguins: { x: number; y: number }[]; snowballs: { x: number; y: number }[]; dist: number }) {
  c.fillStyle = '#e0f2fe'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#f0f9ff'; c.fillRect(0, 460, W, 100);
  // snow fort
  c.fillStyle = '#bae6fd';
  c.fillRect(CASTLE_X, CASTLE_Y, 60, 80);
  c.fillStyle = '#7dd3fc';
  for (let i = 0; i < 4; i++) c.fillRect(CASTLE_X - 5 + i * 18, CASTLE_Y - 10, 14, 12);
  c.font = '38px serif';
  st.penguins.forEach((p) => c.fillText('🐧', p.x - 19, p.y + 14));
  c.fillStyle = '#fff';
  st.snowballs.forEach((b) => { if (b.x > 0) { c.beginPath(); c.arc(b.x, b.y, 9, 0, Math.PI * 2); c.fill(); } });
}
