import { useState } from 'react';
import { BackButton } from '../components/Buttons';
import { TrafficGame } from './TrafficGame';
import { PonyGame } from './PonyGame';
import { SkyGame } from './SkyGame';
import { SpaceGame } from './SpaceGame';
import { BuggyGame } from './BuggyGame';
import { MarketGame } from './MarketGame';
import { PatternGame } from './PatternGame';
import { OceanGame } from './OceanGame';
import { JungleGame } from './JungleGame';
import { FarmGame } from './FarmGame';
import { PizzaGame } from './PizzaGame';
import { FireGame } from './FireGame';
import { FishingGame } from './FishingGame';
import { DinoGame } from './DinoGame';
import { ShadowGame } from './ShadowGame';
import { BalloonGame } from './BalloonGame';
import { MemoryGame } from './MemoryGame';
import { TrainGame } from './TrainGame';
import { IceCreamGame } from './IceCreamGame';
import { RaftGame } from './RaftGame';
import { SnowGame } from './SnowGame';
import { PenaltyGame } from './PenaltyGame';
import { RecycleGame } from './RecycleGame';
import { DotGame } from './DotGame';
import { MarsGame } from './MarsGame';
import { BeeGame } from './BeeGame';
import { PianoGame } from './PianoGame';
import { PirateGame } from './PirateGame';
import { FerrisGame } from './FerrisGame';
import { PartyGame } from './PartyGame';
import { CarnivalGame } from './CarnivalGame';
import { Screen } from '../App';
import { SaveData } from '../lib/store';

type Nav = (to: Screen) => void;

const ENGINES: Record<number, (props: any) => JSX.Element | null> = {
  1: TrafficGame, 2: PonyGame, 3: SkyGame, 4: SpaceGame, 5: BuggyGame, 6: MarketGame, 7: PatternGame,
  8: OceanGame, 9: JungleGame, 10: FarmGame, 11: PizzaGame, 12: FireGame, 13: FishingGame, 14: DinoGame, 15: ShadowGame,
  16: BalloonGame, 17: MemoryGame, 18: TrainGame, 19: IceCreamGame, 20: RaftGame, 21: SnowGame, 22: PenaltyGame,
  23: RecycleGame, 24: DotGame, 25: MarsGame, 26: BeeGame, 27: PianoGame, 28: PirateGame, 29: FerrisGame, 30: PartyGame,
};

// Mini-game picker: mounts the engine for the level; key forces a full clean remount on replay.
export function GameScreen({
  level, navigate, back, save, patch,
}: {
  level: number; navigate: Nav; back: () => void; save: SaveData; patch: (p: Partial<SaveData>) => void;
}) {
  const [runId, setRunId] = useState(0);
  const Engine = ENGINES[level];
  if (!Engine) {
    return (
      <div className="relative flex min-h-dvh flex-col items-center justify-center bg-gradient-to-b from-amber-300 to-orange-300 px-6" dir="rtl">
        <BackButton onClick={back} />
        <div className="bouncy-in rounded-3xl bg-white/95 p-8 text-center shadow-xl">
          <div className="text-6xl">🎮</div>
          <h2 className="mt-3 text-2xl font-black text-slate-800">مرحله {level}</h2>
          <p className="mt-2 font-bold text-slate-500">بازی آماده بارگذاری است!</p>
        </div>
      </div>
    );
  }

  return (
    <Engine
      key={`${level}-${runId}`}
      level={level}
      back={back}
      patch={patch}
      save={save}
      isLastLevel={level === 30}
      onReplayReset={() => setRunId((n) => n + 1)}
      onNext={() => setScreenNext(navigate, level)}
    />
  );
}

// "Next Level": navigate to level+1 (App's navigate already pushes history + remounts cleanly)
function setScreenNext(navigate: Nav, level: number) {
  if (level < 30) navigate({ name: 'game', level: level + 1 });
}
