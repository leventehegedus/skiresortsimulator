import { GameView } from '@/features/game/GameView';
import { MapSelect } from '@/features/map-select/MapSelect';
import { useGame } from '@/store/game';

export default function App() {
  const screen = useGame((s) => s.screen);
  return screen === 'select' ? <MapSelect /> : <GameView />;
}
