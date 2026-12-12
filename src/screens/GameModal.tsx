import { useEffect, useRef, useState } from 'react';
import { Star, RotateCcw, Map as MapIcon, Coins, Heart, Pause, Play } from 'lucide-react';
import { BackButton, BouncyButton } from '../components/Buttons';
import { sfx } from '../lib/audio';
import { VictoryScreen } from './VictoryScreen';

export interface GameResult {
  win: boolean;
  coins: number; // coins earned this run
  stars: number; // 0-3
  score: number;
}

export interface GameHudProps {
  levelName: string;
  coins: number;
  hearts: number;
  paused: boolean;
  onPause: () => void;
}

export function GameHud({ levelName, coins, hearts, paused, onPause }: GameHudProps) {
  return (
    <div className="z-10 flex w-full max-w-md items-center justify-between gap-2 px-4">
      <div className="flex items-center gap-1 rounded-full bg-amber-400 px-3 py-1.5 font-black text-white">
        <Coins size={18} /> {coins}
      </div>
      <h2 className="text-lg font-black text-white drop-shadow">{levelName}</h2>
      <div className="flex items-center gap-2">
        <div className="flex gap-0.5">
          {[0, 1, 2].map((i) => (
            <Heart key={i} size={20} className={i < hearts ? 'fill-rose-500 text-rose-500' : 'text-white/40'} />
          ))}
        </div>
        <button
          onClick={() => { sfx.tap(); onPause(); }}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-sky-600 shadow-[0_3px_0_rgba(0,0,0,0.15)] active:translate-y-0.5"
          aria-label={paused ? 'ادامه' : 'توقف'}
        >
          {paused ? <Play size={20} /> : <Pause size={20} />}
        </button>
      </div>
    </div>
  );
}

export function PauseOverlay({ onResume, onExit }: { onResume: () => void; onExit: () => void }) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/50 p-4" dir="rtl">
      <div className="bouncy-in w-full max-w-xs rounded-3xl bg-white p-6 text-center shadow-2xl">
        <h2 className="text-2xl font-black text-slate-800">توقف</h2>
        <div className="mt-4 flex flex-col gap-3">
          <BouncyButton className="bg-gradient-to-b from-lime-400 to-green-500" onClick={onResume}>
            ادامه بازی
          </BouncyButton>
          <BouncyButton className="bg-gradient-to-b from-slate-400 to-slate-500" onClick={onExit}>
            خروج به نقشه
          </BouncyButton>
        </div>
      </div>
    </div>
  );
}

export function GameModal({
  result, onReplay, onMap, onNext, isLastLevel,
}: {
  result: GameResult;
  onReplay: () => void;
  onMap: () => void;
  onNext?: () => void; // shown on win when provided
  isLastLevel?: boolean;
}) {
  const trophy = isLastLevel && result.win;
  if (trophy) {
    return <VictoryScreen onMap={onMap} onReplay={onReplay} />;
  }
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/50 p-4" dir="rtl">
      <div className="bouncy-in w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl">
        <div className="text-6xl">{trophy ? '🎉' : result.win ? '🏆' : '😢'}</div>
        {trophy && <div className="mt-1 text-4xl animate-bounce">🎉🏆🎉</div>}
        <h2 className={`mt-2 text-3xl font-black ${result.win ? 'text-green-600' : 'text-rose-500'}`}>
          {trophy ? 'قهرمان شدی! همه ۳۰ مرحله را بردی!' : result.win ? 'آفرین! بردی!' : 'باختی! دوباره تلاش کن'}
        </h2>
        <div className="mt-2 text-lg font-black text-slate-600">امتیاز: {result.score}</div>
        <div className="mt-3 flex justify-center gap-1">
          {[1, 2, 3].map((s) => (
            <Star key={s} size={44}
              className={s <= result.stars ? 'fill-amber-400 text-amber-400 animate-bounce' : 'text-slate-200'}
              style={{ animationDelay: `${s * 0.15}s` }}
            />
          ))}
        </div>
        <div className="mt-3 flex items-center justify-center gap-2 text-xl font-black text-amber-600">
          <Coins size={24} /> +{result.coins} سکه
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <BouncyButton className="bg-gradient-to-b from-sky-400 to-blue-500" onClick={() => { sfx.tap(); onReplay(); }}>
            <span className="flex items-center gap-2"><RotateCcw size={22} /> دوباره</span>
          </BouncyButton>
          {result.win && onNext && !isLastLevel && (
            <BouncyButton className="bg-gradient-to-b from-amber-400 to-orange-500" onClick={() => { sfx.tap(); onNext(); }}>
              مرحله بعد
            </BouncyButton>
          )}
          <BouncyButton className="bg-gradient-to-b from-lime-400 to-green-500" onClick={() => { sfx.tap(); onMap(); }}>
            <span className="flex items-center gap-2"><MapIcon size={22} /> نقشه</span>
          </BouncyButton>
        </div>
      </div>
    </div>
  );
}
