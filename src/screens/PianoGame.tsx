import { useEffect, useRef, useState } from 'react';
import { BackButton } from '../components/Buttons';
import { GameModal, GameResult, GameHud, PauseOverlay } from './GameModal';
import { useRunRewards } from '../lib/runRewards';
import { sfx } from '../lib/audio';

const TILES = ['🎹', '🎸', '🥁', '🎺'];
const TILE_COLORS = ['bg-rose-400', 'bg-sky-400', 'bg-lime-400', 'bg-amber-400'];
const GOAL_HITS = 25;

// Level 22 — Kid Piano Rhythm: tap falling tiles before they pass the line
export function PianoGame({ level, back, patch, save, onNext, isLastLevel, onReplayReset }: {
  level: number; back: () => void; patch: (p: any) => void;
  onNext: () => void; isLastLevel?: boolean; onReplayReset: () => void;
  save: { coins: number; unlockedLevels: number[]; levelScores: Record<number, number> };
}) {
  const [coins, setCoins] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [result, setResult] = useState<GameResult | null>(null);
  const [tick, setTick] = useState(0);
  const [applyRewards, resetRewards] = useRunRewards(patch, save, level);
  const tilesRef = useRef(TILES.map((_, i) => ({ id: i, lane: i % 4, y: -i * 140 - 100, hit: false })));
  const nextId = useRef(4);
  const sentRef = useRef(false);

  useEffect(() => {
    tilesRef.current = TILES.map((_, i) => ({ id: i, lane: i % 4, y: -i * 140 - 100, hit: false }));
    nextId.current = 4;
    sentRef.current = false;
    setCoins(0); setHearts(3); setResult(null);
  }, []);

  useEffect(() => {
    if (result) return;
    const iv = setInterval(() => {
      setTick((t) => {
        const tiles = tilesRef.current;
        tiles.forEach((tl) => { tl.y += 9; });
        // recycle tiles that pass the bottom or are hit
        tiles.forEach((tl) => {
          if (tl.y > 520 && !tl.hit) {
            tl.hit = true;
            sfx.crash();
            setHearts((h) => h - 1);
          }
        });
        if (tiles.every((tl) => tl.hit || tl.y > -80)) {
          // respawn a fresh wave
          tilesRef.current = TILES.map((_, i) => ({ id: nextId.current + i, lane: Math.floor(Math.random() * 4), y: -i * 160 - 100, hit: false }));
          nextId.current += 4;
        }
        if (!sentRef.current) {
          setHearts((h) => {
            if (h <= 0 && !sentRef.current) {
              sentRef.current = true;
              setResult({ win: false, coins: coinsRef.current, stars: 0, score: coinsRef.current });
            }
            return h;
          });
        }
        return t + 1;
      });
    }, 33);
    return () => clearInterval(iv);
  }, [result]);

  const coinsRef = useRef(0);
  useEffect(() => { coinsRef.current = coins; }, [coins]);

  useEffect(() => {
    if (hearts <= 0 && !sentRef.current) {
      sentRef.current = true;
      setTimeout(() => setResult({ win: false, coins: coinsRef.current, stars: 0, score: coinsRef.current }), 300);
    }
  }, [hearts]);

  const hit = (lane: number) => {
    if (result || sentRef.current) return;
    const tiles = tilesRef.current;
    const target = tiles.filter((t) => t.lane === lane && !t.hit && t.y > 380 && t.y < 520)
      .sort((a, b) => b.y - a.y)[0];
    if (target) {
      target.hit = true;
      sfx.coin();
      setCoins((c) => {
        const nc = c + 2;
        if (nc >= GOAL_HITS * 2 && !sentRef.current) {
          sentRef.current = true; sfx.win();
          const stars = nc >= 50 ? 3 : nc >= 30 ? 2 : 1;
          setTimeout(() => setResult({ win: true, coins: nc + 20, stars, score: nc }), 200);
        }
        return nc;
      });
      setTick((t) => t + 1);
    } else {
      sfx.tap();
    }
  };

  return (
    <div className="relative flex min-h-dvh flex-col items-center bg-gradient-to-b from-violet-400 to-fuchsia-200 pt-4" dir="rtl">
      <BackButton onClick={() => back()} />
      <GameHud levelName="ریتم پیانو" coins={coins} hearts={Math.max(0, hearts)} paused={false} onPause={() => {}} />
      <p className="z-10 mt-1 rounded-full bg-white/90 px-5 py-1 font-black text-violet-700">کاشی‌ها را قبل از رسیدن به خط بزن!</p>
      <div className="relative z-10 mt-3 h-[480px] w-[340px] overflow-hidden rounded-3xl bg-white/60 shadow-xl" style={{ maxWidth: '92vw' }}>
        {TILES.map((tl, lane) => (
          <div key={lane} className="absolute inset-y-0" style={{ left: `${lane * 25}%`, width: '25%' }}>
            <div className="absolute inset-x-1 bottom-8 h-1 rounded bg-slate-400/60" />
          </div>
        ))}
        {tilesRef.current.filter((t) => !t.hit).map((t) => (
          <button key={t.id} onClick={() => hit(t.lane)}
            className={`absolute flex h-16 w-[23%] items-center justify-center rounded-2xl text-3xl shadow-lg ${TILE_COLORS[t.lane]}`}
            style={{ left: `${t.lane * 25 + 1}%`, top: t.y }}>
            {TILES[t.lane]}
          </button>
        ))}
        {result && (
          <div className="absolute inset-0 z-30">
            <GameModal result={result} onReplay={() => applyRewards(result, () => { onReplayReset();
              resetRewards(); setResult(null); setCoins(0); setHearts(3);
              tilesRef.current = TILES.map((_, i) => ({ id: nextId.current + i, lane: i % 4, y: -i * 140 - 100, hit: false }));
              nextId.current += 4; sentRef.current = false;
            })} onNext={() => applyRewards(result, onNext)}
            isLastLevel={isLastLevel}
            onMap={() => applyRewards(result, back)} />
          </div>
        )}
      </div>
      <div className="z-10 mt-4 mb-4 flex w-[340px] gap-1" style={{ maxWidth: '92vw' }}>
        {TILES.map((tl, lane) => (
          <button key={lane} onClick={() => hit(lane)}
            className={`bouncy h-16 flex-1 rounded-2xl text-3xl text-white shadow-[0_5px_0_rgba(0,0,0,0.2)] ${TILE_COLORS[lane]}`}>
            {tl}
          </button>
        ))}
      </div>
    </div>
  );
}
