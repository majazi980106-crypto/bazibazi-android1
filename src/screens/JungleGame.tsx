import { useEffect, useRef, useState } from 'react';
import { BackButton } from '../components/Buttons';
import { GameModal, GameResult, GameHud, PauseOverlay } from './GameModal';
import { useRunRewards } from '../lib/runRewards';
import { sfx } from '../lib/audio';

const W = 360, H = 560, GOAL = 11700, TOP = 420, FROG_X = 70, SPEED = 240; // ~45s

interface Seg { x: number; w: number; }
interface Obj { x: number; y: number; }

// Level 9 — Jungle Leap: hop across floating logs & lily pads; miss a jump and you splash (lose a heart)
export function JungleGame({ level, back, patch, save, onNext, isLastLevel, onReplayReset }: {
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
  const s = useRef({ vy: 0, airborne: false, y: TOP, coins: 0, segs: [{ x: 0, w: 340 }] as Seg[], bugs: [] as Obj[], dist: 0, sent: false });

  const [applyRewards, resetRewards] = useRunRewards(patch, save, level);

  useEffect(() => {
    const st = s.current;
    st.vy = 0; st.airborne = false; st.y = TOP; st.coins = 0; st.segs = [{ x: 0, w: 340 }]; st.bugs = []; st.dist = 0; st.sent = false;
    setCoins(0); setHearts(3); setResult(null); setPaused(false); pauseRef.current = false;
    const c2d = canvasRef.current?.getContext('2d');
    if (!c2d) return;

    let raf = 0, last = performance.now(), spawn = 0, bug = 0;
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!pauseRef.current && !st.sent) {
        st.dist += dt * SPEED;
        // scroll segments, spawn logs with small gaps
        st.segs.forEach((sg) => { sg.x -= dt * SPEED; });
        st.segs = st.segs.filter((sg) => sg.x + sg.w > -60);
        const rightEnd = st.segs.length ? Math.max(...st.segs.map((sg) => sg.x + sg.w)) : 0;
        spawn += dt * SPEED;
        if (spawn > 260) {
          spawn = 0;
          st.segs.push({ x: rightEnd + 50 + Math.random() * 60, w: 70 + Math.random() * 80 });
        }
        // collectible bugs above gaps
        bug += dt;
        if (bug > 2.2) {
          bug = 0;
          st.bugs.push({ x: W + 30, y: TOP - 90 });
        }
        st.bugs.forEach((o) => { o.x -= dt * SPEED; });
        st.bugs = st.bugs.filter((o) => o.x > -30);
        st.bugs = st.bugs.filter((o) => {
          if (Math.abs(o.x - FROG_X) < 32 && Math.abs(o.y - (st.y - 40)) < 50) { st.coins++; setCoins(st.coins); sfx.coin(); return false; }
          return true;
        });

        // jump physics
        if (st.airborne) {
          st.vy += 2000 * dt;
          st.y += st.vy * dt;
          if (st.y >= TOP) {
            const onLog = st.segs.some((sg) => FROG_X >= sg.x - 10 && FROG_X <= sg.x + sg.w + 10);
            if (onLog) {
              st.y = TOP; st.vy = 0; st.airborne = false;
            } else {
              // splash! lose heart, respawn on next log ahead
              sfx.crash();
              st.y = TOP; st.vy = 0; st.airborne = false;
              setHearts((h) => {
                const left = h - 1;
                if (left <= 0 && !st.sent) {
                  st.sent = true;
                  setTimeout(() => setResult({ win: false, coins: st.coins, stars: 0, score: Math.floor(st.dist) }), 400);
                }
                return left;
              });
              const next = st.segs.find((sg) => sg.x > FROG_X);
              if (next) next.x = FROG_X + 5; // rescue: pull next log under the frog
            }
          }
        }
        if (st.dist > GOAL && !st.sent) {
          st.sent = true; sfx.win();
          const stars = st.coins >= 10 ? 3 : st.coins >= 5 ? 2 : 1;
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
    if (st.sent || pauseRef.current || st.airborne) return;
    st.airborne = true; st.vy = -780; sfx.jump();
  };

  const togglePause = () => { if (!result) { pauseRef.current = !pauseRef.current; setPaused(pauseRef.current); } };
  const exitToMap = () => { pauseRef.current = true; back(); };

  return (
    <div className="relative flex min-h-dvh flex-col items-center bg-gradient-to-b from-green-400 to-emerald-200 pt-4" dir="rtl">
      <BackButton onClick={exitToMap} />
      <GameHud levelName="پرش در جنگل" coins={coins} hearts={Math.max(0, hearts)} paused={paused} onPause={togglePause} />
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
        className="bouncy mt-5 mb-4 flex h-20 w-44 items-center justify-center rounded-full bg-gradient-to-b from-green-500 to-emerald-600 text-xl font-black text-white shadow-[0_6px_0_rgba(0,0,0,0.25)]"
        aria-label="بپر"
      >
        بپر!
      </button>
    </div>
  );
}

function draw(c: CanvasRenderingContext2D, st: { y: number; segs: Seg[]; bugs: Obj[]; dist: number }) {
  // jungle sky
  c.fillStyle = '#a7f3d0'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#fde047'; c.beginPath(); c.arc(300, 70, 32, 0, Math.PI * 2); c.fill();
  // river below
  c.fillStyle = '#38bdf8'; c.fillRect(0, TOP + 20, W, H - TOP - 20);
  // logs & lily pads
  st.segs.forEach((sg, i) => {
    c.fillStyle = i % 2 === 0 ? '#92400e' : '#15803d';
    c.beginPath();
    c.ellipse(sg.x + sg.w / 2, TOP + 20, sg.w / 2, 18, 0, 0, Math.PI * 2);
    c.fill();
  });
  c.font = '30px serif';
  st.bugs.forEach((o) => c.fillText('🪰', o.x - 15, o.y));
  c.font = '48px serif';
  c.fillText('🐸', FROG_X - 24, st.y + 14);
}
