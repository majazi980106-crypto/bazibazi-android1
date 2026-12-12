import { useEffect, useRef, useState } from 'react';
import { Map as MapIcon, RotateCcw, Star, Coins } from 'lucide-react';
import { BouncyButton } from '../components/Buttons';
import { sfx } from '../lib/audio';
import { loadSave } from '../lib/store';

interface Particle {
  x: number; y: number; vx: number; vy: number;
  life: number; maxLife: number; color: string;
  size: number; kind: 'spark' | 'confetti'; rot: number; vr: number;
}

export function VictoryScreen({ onMap, onReplay }: { onMap: () => void; onReplay: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [stats, setStats] = useState<{ totalStars: number; totalCoins: number } | null>(null);

  useEffect(() => {
    sfx.win();
    // small delay so the final run's rewards are already written to storage
    const t = setTimeout(() => {
      const s = loadSave();
      setStats({
        totalStars: Object.values(s.levelScores).reduce((a, b) => a + b, 0),
        totalCoins: s.coins,
      });
    }, 80);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0;
    let h = 0;
    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const COLORS = ['#fbbf24', '#f472b6', '#34d399', '#38bdf8', '#f87171', '#facc15', '#fb923c'];
    const parts: Particle[] = [];
    const rockets: { x: number; y: number; vy: number; targetY: number; color: string }[] = [];

    const burst = (x: number, y: number, color: string) => {
      const n = 60;
      for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 * i) / n + Math.random() * 0.25;
        const sp = 1.5 + Math.random() * 4.5;
        parts.push({
          x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          life: 0, maxLife: 70 + Math.random() * 50,
          color: Math.random() < 0.35 ? '#fde047' : color,
          size: 1.5 + Math.random() * 2.5, kind: 'spark', rot: 0, vr: 0,
        });
      }
    };

    const spawnRocket = () => {
      rockets.push({
        x: w * (0.12 + Math.random() * 0.76),
        y: h + 10,
        vy: -(5.5 + Math.random() * 3),
        targetY: h * (0.15 + Math.random() * 0.4),
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
      });
    };
    for (let i = 0; i < 3; i++) spawnRocket();

    const spawnConfetti = () => {
      parts.push({
        x: Math.random() * w, y: -8,
        vx: (Math.random() - 0.5) * 1.2, vy: 1 + Math.random() * 2,
        life: 0, maxLife: 400,
        color: Math.random() < 0.7 ? '#fcd34d' : '#f59e0b',
        size: 3 + Math.random() * 4, kind: 'confetti',
        rot: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 0.2,
      });
    };

    let last = performance.now();
    let sinceRocket = 0;
    let sinceConfetti = 0;

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 16.7, 3);
      last = now;
      sinceRocket += dt;
      sinceConfetti += dt;
      if (sinceRocket > 45) { spawnRocket(); sinceRocket = 0; }
      if (sinceConfetti > 6) { spawnConfetti(); spawnConfetti(); sinceConfetti = 0; }

      ctx.clearRect(0, 0, w, h);

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.y += r.vy * dt;
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#fde68a';
        ctx.fillRect(r.x - 1.5, r.y, 3, 8);
        parts.push({ x: r.x, y: r.y + 8, vx: (Math.random() - 0.5) * 0.6, vy: 0.5, life: 0, maxLife: 20, color: '#fbbf24', size: 1.5, kind: 'spark', rot: 0, vr: 0 });
        if (r.y <= r.targetY) { burst(r.x, r.y, r.color); rockets.splice(i, 1); }
      }

      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.life += dt;
        if (p.kind === 'spark') {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 0.05 * dt;
          p.vx *= 0.985;
          p.vy *= 0.985;
        } else {
          p.x += (p.vx + Math.sin(p.life * 0.08 + p.rot) * 0.6) * dt;
          p.y += p.vy * dt;
          p.rot += p.vr * dt;
        }
        if (p.life >= p.maxLife || p.y > h + 20) { parts.splice(i, 1); continue; }
        ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.fillStyle = p.color;
        if (p.kind === 'confetti') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, []);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-gradient-to-b from-indigo-950 via-indigo-900 to-slate-950" dir="rtl">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      <div className="relative z-10 flex h-full flex-col items-center justify-center px-6 text-center">
        <div className="bouncy-in text-8xl drop-shadow-[0_0_25px_rgba(250,204,21,0.8)]">🏆</div>
        <div className="mt-2 animate-bounce text-4xl">🎉✨🎉</div>
        <h1 className="mt-4 max-w-md text-3xl font-black leading-snug text-amber-300 drop-shadow-[0_3px_0_rgba(0,0,0,0.4)]">
          تبریک قهرمان! تمام مراحل بازی بازی رو فتح کردی! 🏆🎉
        </h1>
        <div className="mt-6 flex items-center gap-3">
          <div className="rounded-2xl bg-white/10 px-5 py-3 backdrop-blur">
            <div className="flex items-center justify-center gap-1 text-2xl font-black text-amber-300">
              <Star className="fill-amber-300 text-amber-300" size={24} />
              {stats ? stats.totalStars : '…'}
            </div>
            <div className="mt-1 text-sm font-bold text-white/80">ستاره‌ها</div>
          </div>
          <div className="rounded-2xl bg-white/10 px-5 py-3 backdrop-blur">
            <div className="flex items-center justify-center gap-1 text-2xl font-black text-amber-300">
              <Coins size={24} />
              {stats ? stats.totalCoins : '…'}
            </div>
            <div className="mt-1 text-sm font-bold text-white/80">سکه‌ها</div>
          </div>
        </div>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <BouncyButton className="bg-gradient-to-b from-lime-400 to-green-500" onClick={() => { sfx.tap(); onMap(); }}>
            <span className="flex items-center gap-2"><MapIcon size={22} /> بازگشت به نقشه</span>
          </BouncyButton>
          <BouncyButton className="bg-gradient-to-b from-sky-400 to-blue-500" onClick={() => { sfx.tap(); onReplay(); }}>
            <span className="flex items-center gap-2"><RotateCcw size={22} /> بازی دوباره</span>
          </BouncyButton>
        </div>
      </div>
      <div className="absolute bottom-4 left-0 right-0 z-10 text-center text-sm font-bold text-white/70">
        ساخته شده توسط طهماسبی
      </div>
    </div>
  );
}
