import { useState } from 'react';
import { Coins, Music2, Music, ShoppingCart, Map as MapIcon, Gift, X } from 'lucide-react';
import { Clouds } from '../components/Clouds';
import { BouncyButton } from '../components/Buttons';
import { AVATARS, ACCESSORIES, findItem } from '../lib/avatars';
import { claimDaily, SaveData, DAILY_REWARDS } from '../lib/store';
import { isMusicOn, setMusicOn, sfx, startMusic } from '../lib/audio';
import { Screen } from '../App';

type Nav = (to: Screen) => void;
type Patch = (patch: Partial<SaveData>) => void;

export function HomeScreen({ navigate, save, patch }: { navigate: Nav; save: SaveData; patch: Patch }) {
  const [showGift, setShowGift] = useState(false);
  const [claimed, setClaimed] = useState<number | null>(null);
  const music = isMusicOn();
  const avatar = findItem(save.selectedAvatar) ?? AVATARS[0];
  const acc = save.selectedAccessory ? findItem(save.selectedAccessory) : null;
  const canClaim = save.dailyReward.lastClaimDate !== new Date().toISOString().slice(0, 10);
  const nextStreak = (save.dailyReward.streak % 7) + 1;

  const toggleMusic = () => {
    const next = !music;
    setMusicOn(next);
    if (next) startMusic();
    patch({ musicOn: next });
  };

  const claim = () => {
    const res = claimDaily(save);
    if (res) { sfx.gift(); patch(res.data); setClaimed(res.reward); }
  };

  const closeGift = () => { setShowGift(false); setClaimed(null); };

  return (
    <div className="relative flex min-h-dvh flex-col items-center bg-gradient-to-b from-sky-400 via-sky-300 to-emerald-300 px-4 pb-20 pt-6" dir="rtl">
      <Clouds />
      <div className="z-10 flex w-full max-w-md items-center justify-between gap-2">
        <button
          onClick={toggleMusic}
          className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-sky-600 shadow-[0_4px_0_rgba(0,0,0,0.15)] active:translate-y-1"
          aria-label={music ? 'قطع موسیقی' : 'پخش موسیقی'}
        >
          {music ? <Music2 size={24} /> : <Music size={24} className="text-slate-400" />}
        </button>
        <h1 className="text-4xl font-black text-white drop-shadow-[0_3px_0_rgba(0,0,0,0.2)]">بازی بازی</h1>
        <div className="flex items-center gap-1 rounded-full bg-amber-400 px-4 py-2 text-lg font-black text-white shadow-[0_4px_0_rgba(0,0,0,0.15)]">
          <Coins size={20} />
          {save.coins}
        </div>
      </div>

      <div className={`z-10 relative mt-6 flex h-36 w-36 items-center justify-center rounded-full bg-gradient-to-br ${avatar.color} shadow-[0_8px_0_rgba(0,0,0,0.15)]`}>
        <span className="animate-bounce text-7xl">{avatar.emoji}</span>
        {acc && <span className="absolute -top-2 right-0 text-4xl drop-shadow">{acc.emoji}</span>}
      </div>
      <p className="z-10 mt-2 text-xl font-black text-white drop-shadow">{avatar.name}</p>

      <div className="z-10 mt-6 flex w-full max-w-md flex-col items-center gap-4">
        <BouncyButton className="w-full bg-gradient-to-b from-lime-400 to-green-500" onClick={() => navigate({ name: 'map' })}>
          <span className="flex items-center justify-center gap-2"><MapIcon size={26} /> نقشه بازی</span>
        </BouncyButton>
        <BouncyButton className="w-full bg-gradient-to-b from-orange-400 to-rose-500" onClick={() => navigate({ name: 'shop' })}>
          <span className="flex items-center justify-center gap-2"><ShoppingCart size={26} /> فروشگاه</span>
        </BouncyButton>
        <button
          onClick={() => { sfx.tap(); if (canClaim) setShowGift(true); }}
          className="relative mt-1 flex items-center gap-2 rounded-full bg-white/90 px-6 py-3 font-black text-amber-600 shadow-[0_4px_0_rgba(0,0,0,0.15)] active:translate-y-1"
        >
          <Gift size={24} /> هدیه روزانه
          {canClaim && (
            <>
              <span className="absolute -left-1 -top-1 h-4 w-4 animate-ping rounded-full bg-rose-500" />
              <span className="absolute -left-1 -top-1 h-4 w-4 rounded-full bg-rose-500" />
            </>
          )}
        </button>
      </div>

      <footer className="z-10 mt-auto pt-6 text-lg font-bold text-white/95 drop-shadow">ساخته شده توسط طهماسبی</footer>

      {showGift && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4" dir="rtl">
          <div className="bouncy-in relative w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl">
            <button onClick={closeGift} className="absolute left-3 top-3 text-slate-400" aria-label="بستن">
              <X size={24} />
            </button>
            {claimed === null ? (
              <>
                <Gift size={48} className="mx-auto text-amber-500" />
                <h2 className="mt-2 text-2xl font-black text-slate-800">هدیه روزانه</h2>
                <div className="mt-4 grid grid-cols-7 gap-1">
                  {DAILY_REWARDS.map((r, i) => {
                    const d = i + 1;
                    return (
                      <div
                        key={d}
                        className={`flex h-11 flex-col items-center justify-center rounded-xl text-[11px] font-black leading-none ${
                          d < nextStreak ? 'bg-green-400 text-white'
                          : d === nextStreak ? 'animate-pulse bg-amber-300 text-amber-900'
                          : 'bg-slate-100 text-slate-400'
                        }`}
                      >
                        <span>روز {d}</span>
                        <span>{r}</span>
                      </div>
                    );
                  })}
                </div>
                <p className="mt-3 font-bold text-slate-500">امروز: {DAILY_REWARDS[nextStreak - 1]} سکه! هر روز بیا تا ۵۰۰ سکه بگیری.</p>
                <BouncyButton className="mt-4 w-full bg-gradient-to-b from-amber-400 to-orange-500" onClick={claim}>
                  دریافت جایزه
                </BouncyButton>
              </>
            ) : (
              <>
                <div className="text-6xl animate-bounce">🎉</div>
                <h2 className="mt-2 text-2xl font-black text-green-600">+{claimed} سکه!</h2>
                <p className="mt-2 font-bold text-slate-500">فردا دوباره بیا تا جایزه بزرگ‌تر بگیری!</p>
                <BouncyButton className="mt-4 w-full bg-gradient-to-b from-lime-400 to-green-500" onClick={closeGift}>
                  باشه!
                </BouncyButton>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
