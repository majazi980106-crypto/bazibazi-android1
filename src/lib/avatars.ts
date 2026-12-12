export interface ItemDef {
  id: string;
  name: string;
  price: number;
  emoji: string;
  color: string; // gradient classes
  kind: 'avatar' | 'accessory';
}

export const AVATARS: ItemDef[] = [
  { id: 'cat', name: 'گربه ملوس', price: 0, emoji: '🐱', color: 'from-rose-300 to-pink-400', kind: 'avatar' },
  { id: 'puppy', name: 'سگه توله', price: 0, emoji: '🐶', color: 'from-amber-300 to-orange-400', kind: 'avatar' },
  { id: 'bunny', name: 'خرگوش بامزه', price: 50, emoji: '🐰', color: 'from-pink-200 to-rose-300', kind: 'avatar' },
  { id: 'chick', name: 'جوجه طلایی', price: 50, emoji: '🐣', color: 'from-yellow-200 to-amber-300', kind: 'avatar' },
  { id: 'fox', name: 'روباه باهوش', price: 100, emoji: '🦊', color: 'from-orange-300 to-red-400', kind: 'avatar' },
  { id: 'koala', name: 'کوالای خواب‌آلو', price: 100, emoji: '🐨', color: 'from-slate-200 to-slate-400', kind: 'avatar' },
  { id: 'panda', name: 'پاندای بامزه', price: 150, emoji: '🐼', color: 'from-slate-300 to-slate-500', kind: 'avatar' },
  { id: 'lion', name: 'شیر ناز', price: 150, emoji: '🦁', color: 'from-amber-300 to-yellow-500', kind: 'avatar' },
  { id: 'dino', name: 'دایناسور', price: 200, emoji: '🦖', color: 'from-lime-300 to-green-500', kind: 'avatar' },
  { id: 'unicorn', name: 'تک‌شاخ جادویی', price: 200, emoji: '🦄', color: 'from-fuchsia-300 to-purple-400', kind: 'avatar' },
  { id: 'frog', name: 'قورباغه شادی', price: 250, emoji: '🐸', color: 'from-green-300 to-emerald-500', kind: 'avatar' },
  { id: 'penguin', name: 'پنگوئن یخی', price: 250, emoji: '🐧', color: 'from-sky-200 to-blue-400', kind: 'avatar' },
  { id: 'monkey', name: 'میمون شیطون', price: 300, emoji: '🐵', color: 'from-amber-200 to-amber-500', kind: 'avatar' },
  { id: 'astronaut', name: 'فضانورد', price: 350, emoji: '🧑‍🚀', color: 'from-sky-300 to-indigo-400', kind: 'avatar' },
  { id: 'robot', name: 'ربات کوچولو', price: 400, emoji: '🤖', color: 'from-teal-300 to-cyan-500', kind: 'avatar' },
  { id: 'wizard', name: 'جادوگر مهربان', price: 500, emoji: '🧙', color: 'from-violet-300 to-indigo-500', kind: 'avatar' },
];

export const ACCESSORIES: ItemDef[] = [
  { id: 'sunglasses', name: 'عینک آفتابی', price: 120, emoji: '🕶️', color: 'from-slate-200 to-slate-400', kind: 'accessory' },
  { id: 'crown', name: 'تاج پادشاهی', price: 250, emoji: '👑', color: 'from-amber-200 to-yellow-400', kind: 'accessory' },
];

export const findItem = (id: string) => [...AVATARS, ...ACCESSORIES].find((i) => i.id === id);
