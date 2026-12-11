import { useEffect } from 'react';
import { GraduationCap } from 'lucide-react';
import { Clouds } from '../components/Clouds';

export function Splash({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2000);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center bg-gradient-to-b from-sky-400 via-sky-300 to-emerald-300" dir="rtl">
      <Clouds />
      <div className="z-10 flex flex-col items-center gap-6">
        <div className="animate-bounce text-7xl">🎮</div>
        <h1 className="text-6xl font-black text-white drop-shadow-[0_4px_0_rgba(0,0,0,0.2)]">بازی بازی</h1>
        <div className="h-3 w-48 overflow-hidden rounded-full bg-white/50">
          <div className="h-full w-full origin-right animate-[loadbar_2s_ease-out_forwards] rounded-full bg-gradient-to-l from-amber-400 to-rose-400" />
        </div>
        <p className="mt-8 text-lg font-bold text-white/95 drop-shadow">ساخته شده توسط طهماسبی</p>
      </div>
      <GraduationCap className="absolute bottom-4 right-4 text-white/60" size={22} />
      <style>{`@keyframes loadbar { from { transform: scaleX(0); } to { transform: scaleX(1); } }`}</style>
    </div>
  );
}
