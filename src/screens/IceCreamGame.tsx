import { useEffect, useRef, useState } from 'react';
import { ChevronsLeft, ChevronsRight } from 'lucide-react';
import { BackButton } from '../components/Buttons';
import { GameModal, GameResult, GameHud, PauseOverlay } from './GameModal';
import { useRunRewards } from '../lib/runRewards';
import { sfx } from '../lib/audio';

const W = 360, H = 560, GOAL = 9900, CONE_Y = 480; // ~45s

interface Scoop { x: number; y: number; flavor: string; caught?: boolean; counted?: boolean; }

const FLAVORS = ['🍓', '🍫', '🟡', '🟢'];

// Level 17 — Ice Cream Tower: catch falling scoops with the cone
export function IceCreamGame({ level, back, patch, save, onNext, isLastLevel, onReplayReset }: {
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
  const s = useRef({ x: W / 2, target: W / 2, coins: 0, scoops: [] as Scoop[], dist: 0, sent: false });

  const [applyRewards, resetRewards] = useRunRewards(patch, save, level);

  useEffect(() => {
    const st = s.current;
    st.x = W / 2; st.target = W / 2; st.coins = 0; st.scoops = []; st.dist = 0; st.sent = false;
    setCoins(0); setHearts(3); setResult(null); setPaused(false); pauseRef.current = false;
    const c2d = canvasRef.current?.getContext('2d');
    if (!c2d) return;
    let raf = 0, last = performance.now(), spawn = 0;
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!pauseRef.current && !st.sent) {
        st.dist += dt * 200;
        st.x += (st.target - st.x) * Math.min(1, dt * 10);
        spawn += dt;
        if (spawn > 0.8) {
          spawn = 0;
          st.scoops.push({ x: 40 + Math.random() * (W - 80), y: -20, flavor: FLAVORS[Math.floor(Math.random() * FLAVORS.length)] });
        }
        st.scoops.forEach((o) => { o.y += dt * 240; });
        st.scoops = st.scoops.filter((o) => !o.caught && o.y < H + 30);
        st.scoops.forEach((o) => {
          if (o.y > CONE_Y - 40 && o.y < CONE_Y - 10 && Math.abs(o.x - st.x) < 40) {
            o.caught = true; st.coins++; setCoins(st.coins); sfx.coin();
          }
        });
        // dropped scoops
        for (const o of st.scoops) {
          if (o.y >= H - 10 && !o.caught && !o.counted) {
            o.counted = true;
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
    <div className="relative flex min-h-dvh flex-col items-center bg-gradient-to-b from-pink-300 to-amber-100 pt-4" dir="rtl">
      <BackButton onClick={exitToMap} />
      <GameHud levelName="برج بستنی" coins={coins} hearts={Math.max(0, hearts)} paused={paused} onPause={togglePause} />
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
        <button onClick={() => steer(-50)} className="bouncy flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-b from-pink-400 to-rose-600 text-white shadow-[0_6px_0_rgba(0,0,0,0.25)]" aria-label="چپ">
          <ChevronsLeft size={40} />
        </button>
        <button onClick={() => steer(50)} className="bouncy flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-b from-pink-400 to-rose-600 text-white shadow-[0_6px_0_rgba(0,0,0,0.25)]" aria-label="راست">
          <ChevronsRight size={40} />
        </button>
      </div>
    </div>
  );
}

function draw(c: CanvasRenderingContext2D, st: { x: number; scoops: Scoop[]; dist: number }) {
  c.fillStyle = '#fed7aa'; c.fillRect(0, 0, W, H);
  st.scoops.forEach((o) => { c.font = '34px serif'; c.fillText(o.flavor === '🟡' ? '🍨' : o.flavor, o.x - 17, o.y); });
  // cone
  c.fillStyle = '#d97706';
  c.beginPath(); c.moveTo(st.x - 20, CONE_Y - 10); c.lineTo(st.x + 20, CONE_Y - 10); c.lineTo(st.x, CONE_Y + 40); c.fill();
}
