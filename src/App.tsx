import { useEffect, useState } from 'react';
import { HomeScreen } from './screens/HomeScreen';
import { RoadmapScreen } from './screens/RoadmapScreen';
import { ShopScreen } from './screens/ShopScreen';
import { GameScreen } from './screens/GameScreen';
import { Splash } from './screens/Splash';
import { useSave } from './lib/store';
import { isMusicOn, setMusicOn, startMusic } from './lib/audio';

export type Screen =
  | { name: 'home' }
  | { name: 'map' }
  | { name: 'shop' }
  | { name: 'game'; level: number };

function parseHash(hash: string): Screen {
  const parts = hash.replace(/^#/, '').split('/');
  if (parts[0] === 'shop') return { name: 'shop' };
  if (parts[0] === 'map') return { name: 'map' };
  if (parts[0] === 'game') return { name: 'game', level: Number(parts[1]) || 1 };
  return { name: 'home' };
}

export default function App() {
  const [splashDone, setSplashDone] = useState(false);
  const [screen, setScreen] = useState<Screen>(() => parseHash(location.hash));
  const [save, patch] = useSave();

  // Restore music preference + start on first interaction (autoplay policy)
  useEffect(() => {
    if (save.musicOn) setMusicOn(true);
    const kick = () => { if (isMusicOn()) startMusic(); window.removeEventListener('pointerdown', kick); };
    window.addEventListener('pointerdown', kick);
    return () => window.removeEventListener('pointerdown', kick);
  }, []);

  // Sync screen with browser history so Android back button navigates in-app
  useEffect(() => {
    const onPop = () => setScreen(parseHash(location.hash));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = (to: Screen) => {
    const depth = (history.state?.depth ?? 1) + 1;
    const hash = to.name === 'game' ? `#/game/${to.level}` : `#/${to.name}`;
    history.pushState({ depth }, '', hash);
    setScreen(to);
  };

  const back = () => {
    if ((history.state?.depth ?? 1) > 1) history.back();
    else setScreen({ name: 'home' });
  };

  if (!splashDone) return <Splash onDone={() => setSplashDone(true)} />;

  return (
    <div className="relative min-h-dvh overflow-hidden font-[Vazirmatn]">
      {screen.name === 'home' && <HomeScreen navigate={navigate} save={save} patch={patch} />}
      {screen.name === 'map' && <RoadmapScreen navigate={navigate} back={back} save={save} />}
      {screen.name === 'shop' && <ShopScreen navigate={navigate} back={back} save={save} patch={patch} />}
      {screen.name === 'game' && <GameScreen level={screen.level} navigate={navigate} back={back} save={save} patch={patch} />}
    </div>
  );
}
