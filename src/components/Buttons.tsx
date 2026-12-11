import { ArrowRight } from 'lucide-react';
import { sfx } from '../lib/audio';

// Big child-friendly circular back button (RTL: arrow points right)
export function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={() => { sfx.tap(); onClick(); }}
      className="absolute left-4 top-4 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-white text-sky-600 shadow-[0_4px_0_rgba(0,0,0,0.15)] transition active:translate-y-1 active:shadow-none"
      aria-label="بازگشت"
    >
      <ArrowRight size={30} strokeWidth={3} />
    </button>
  );
}

// Bouncy gradient action button
export function BouncyButton({
  children, onClick, className = '', disabled = false,
}: {
  children: React.ReactNode;
  onClick: () => void;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <button
      disabled={disabled}
      onClick={() => { sfx.tap(); onClick(); }}
      className={`bouncy rounded-3xl px-8 py-4 text-xl font-black text-white shadow-[0_6px_0_rgba(0,0,0,0.2)] disabled:opacity-50 ${className}`}
    >
      {children}
    </button>
  );
}
