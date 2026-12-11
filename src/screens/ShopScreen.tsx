import { Coins, Check } from 'lucide-react';
import { BackButton, BouncyButton } from '../components/Buttons';
import { Clouds } from '../components/Clouds';
import { AVATARS, ACCESSORIES, ItemDef } from '../lib/avatars';
import { SaveData } from '../lib/store';
import { sfx } from '../lib/audio';
import { Screen } from '../App';

type Nav = (to: Screen) => void;
type Patch = (p: Partial<SaveData>) => void;

export function ShopScreen({ back, save, patch }: { navigate: Nav; back: () => void; save: SaveData; patch: Patch }) {
  const buy = (item: ItemDef) => {
    const owned = item.kind === 'avatar' ? save.ownedAvatars.includes(item.id) : save.ownedAccessories.includes(item.id);
    if (owned) {
      sfx.tap();
      patch(item.kind === 'avatar' ? { selectedAvatar: item.id } : { selectedAccessory: save.selectedAccessory === item.id ? null : item.id });
    } else if (save.coins >= item.price) {
      sfx.coin();
      patch(
        item.kind === 'avatar'
          ? { coins: save.coins - item.price, ownedAvatars: [...save.ownedAvatars, item.id], selectedAvatar: item.id }
          : { coins: save.coins - item.price, ownedAccessories: [...save.ownedAccessories, item.id], selectedAccessory: item.id }
      );
    } else {
      sfx.lose();
    }
  };

  const card = (item: ItemDef) => {
    const owned = item.kind === 'avatar' ? save.ownedAvatars.includes(item.id) : save.ownedAccessories.includes(item.id);
    const selected = item.kind === 'avatar' ? save.selectedAvatar === item.id : save.selectedAccessory === item.id;
    const affordable = save.coins >= item.price;
    return (
      <div key={item.id} className={`rounded-3xl bg-white/95 p-4 text-center shadow-[0_5px_0_rgba(0,0,0,0.15)] ${selected ? 'ring-4 ring-green-400' : ''}`}>
        <div className={`mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br ${item.color} text-5xl`}>
          {item.emoji}
        </div>
        <div className="mt-2 font-black text-slate-800">{item.name}</div>
        {selected ? (
          <div className="mt-2 flex items-center justify-center gap-1 font-black text-green-600"><Check size={20} /> انتخاب شد</div>
        ) : owned ? (
          <BouncyButton className="mt-2 !px-4 !py-2 !text-base bg-gradient-to-b from-sky-400 to-blue-500" onClick={() => buy(item)}>
            {item.kind === 'avatar' ? 'انتخاب' : 'پوشیدن'}
          </BouncyButton>
        ) : (
          <BouncyButton
            className={`mt-2 !px-4 !py-2 !text-base ${affordable ? 'bg-gradient-to-b from-amber-400 to-orange-500' : 'bg-gradient-to-b from-slate-300 to-slate-400'}`}
            onClick={() => buy(item)}
          >
            <span className="flex items-center gap-1"><Coins size={18} /> {item.price}</span>
          </BouncyButton>
        )}
      </div>
    );
  };

  return (
    <div className="relative min-h-dvh bg-gradient-to-b from-fuchsia-400 via-rose-300 to-amber-300 pb-10" dir="rtl">
      <Clouds />
      <BackButton onClick={back} />
      <div className="flex items-center justify-center gap-2 pt-6">
        <h1 className="text-3xl font-black text-white drop-shadow-[0_3px_0_rgba(0,0,0,0.2)]">فروشگاه</h1>
        <div className="flex items-center gap-1 rounded-full bg-amber-400 px-4 py-1.5 font-black text-white shadow">
          <Coins size={18} /> {save.coins}
        </div>
      </div>

      <h2 className="relative z-10 mx-auto mt-6 max-w-md px-6 text-right text-lg font-black text-white drop-shadow">آواتارها</h2>
      <div className="relative z-10 mx-auto mt-2 grid max-w-md grid-cols-2 gap-4 px-6">
        {AVATARS.map(card)}
      </div>

      <h2 className="relative z-10 mx-auto mt-6 max-w-md px-6 text-right text-lg font-black text-white drop-shadow">اکسسوری‌ها</h2>
      <div className="relative z-10 mx-auto mt-2 grid max-w-md grid-cols-2 gap-4 px-6">
        {ACCESSORIES.map(card)}
      </div>
    </div>
  );
}
