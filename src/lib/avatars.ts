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
  { id: 'puppy', name: 'سگه توله', price: 150, emoji: '🐶', color: 'from-amber-300 to-orange-400', kind: 'avatar' },
  { id: 'panda', name: 'پاندای بامزه', price: 300, emoji: '🐼', color: 'from-slate-300 to-slate-500', kind: 'avatar' },
  { id: 'dino', name: 'دایناسور', price: 400, emoji: '🦖', color: 'from-lime-300 to-green-500', kind: 'avatar' },
  { id: 'astronaut', name: 'فضانورد', price: 500, emoji: '🧑‍🚀', color: 'from-sky-300 to-indigo-400', kind: 'avatar' },
];

export const ACCESSORIES: ItemDef[] = [
  { id: 'sunglasses', name: 'عینک آفتابی', price: 120, emoji: '🕶️', color: 'from-slate-200 to-slate-400', kind: 'accessory' },
  { id: 'crown', name: 'تاج پادشاهی', price: 250, emoji: '👑', color: 'from-amber-200 to-yellow-400', kind: 'accessory' },
];

export const findItem = (id: string) => [...AVATARS, ...ACCESSORIES].find((i) => i.id === id);
