import { Lock, Star, Coins } from 'lucide-react';
import { BackButton } from '../components/Buttons';
import { Clouds } from '../components/Clouds';
import { SaveData } from '../lib/store';
import { sfx } from '../lib/audio';
import { Screen } from '../App';

const TOTAL = 30;
const LEVEL_NAMES: Record<number, string> = {
  1: 'قهرمان ترافیک', 2: 'دویدم دومیدانی پونی', 3: 'خلبان آسمان', 4: 'کاوشگر فضایی',
  5: 'ماشین شیطون', 6: 'بازی فروشگاه', 7: 'کارآگاه الگوها',
  8: 'اقیانوس پاکیزه', 9: 'پرش در جنگل', 10: 'مزرعه شاد', 11: 'سرآشپز پیتزا',
  12: 'آتش‌نشان قهرمان', 13: 'ماهیگیری رنگین‌کمان', 14: 'ماجراجویی دایناسور', 15: 'بازی سایه‌ها',
  16: 'بالن‌سواری در کوهستان', 17: 'حافظه میوه‌ها', 18: 'لکوموتیوران', 19: 'برج بستنی',
  20: 'قایق‌رانی خروشان', 21: 'قلعه برفی', 22: 'ستاره پنالتی', 23: 'قهرمان بازیافت',
  24: 'نقطه به نقطه جادویی', 25: 'کاوشگر مریخ', 26: 'زنبور طلایی', 27: 'ریتم پیانو',
  28: 'گنج جزیره دزدان', 29: 'شهربازی شاد', 30: 'جشن بزرگ بازی بازی',
};
const COLORS = ['from-rose-400 to-red-500', 'from-amber-400 to-orange-500', 'from-lime-400 to-green-500', 'from-sky-400 to-blue-500', 'from-fuchsia-400 to-pink-500'];

type Nav = (to: Screen) => void;

export function RoadmapScreen({ navigate, back, save }: { navigate: Nav; back: () => void; save: SaveData }) {
  const levels = Array.from({ length: TOTAL }, (_, i) => i + 1);

  const open = (lv: number) => {
    if (!save.unlockedLevels.includes(lv)) return;
    sfx.tap();
    navigate({ name: 'game', level: lv });
  };

  return (
    <div className="relative min-h-dvh bg-gradient-to-b from-indigo-400 via-sky-400 to-emerald-300 pb-10" dir="rtl">
      <Clouds />
      <BackButton onClick={back} />
      <h1 className="pt-6 text-center text-3xl font-black text-white drop-shadow-[0_3px_0_rgba(0,0,0,0.2)]">نقشه مراحل</h1>
      <p className="text-center font-bold text-white/90">از ۱ تا ۳۰ — فقط مراحل باز شده را می‌توانی بازی کنی</p>

      <div className="relative z-10 mx-auto mt-6 flex max-w-md flex-col items-center gap-4 px-6">
        {levels.map((lv) => {
          const unlocked = save.unlockedLevels.includes(lv);
          const stars = save.levelScores[lv] ?? 0;
          const color = COLORS[(lv - 1) % COLORS.length];
          const isPlayable = lv in LEVEL_NAMES;
          const playable = unlocked && isPlayable;
          return (
            <button
              key={lv}
              onClick={() => open(lv)}
              disabled={!playable}
              className={`bouncy flex w-full items-center gap-4 rounded-3xl p-4 text-right shadow-[0_5px_0_rgba(0,0,0,0.2)] ${
                playable ? `bg-gradient-to-b ${color} text-white` : 'bg-white/60 text-slate-400'
              }`}
            >
              <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-2xl font-black ${
                playable ? 'bg-white/30' : 'bg-slate-300/60'
              }`}>
                {unlocked ? lv : <Lock size={24} />}
              </div>
              <div className="flex-1">
                <div className="text-lg font-black">
                  مرحله {lv} {LEVEL_NAMES[lv] ? `— ${LEVEL_NAMES[lv]}` : ''}
                </div>
                <div className="flex gap-0.5">
                  {[1, 2, 3].map((s) => (
                    <Star key={s} size={20} className={s <= stars ? 'fill-amber-300 text-amber-300' : 'text-white/40'} />
                  ))}
                </div>
              </div>
              {!unlocked && <Coins size={20} className="text-amber-500/70" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
