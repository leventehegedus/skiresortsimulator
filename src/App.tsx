import { Shell } from '@/features/game/Shell';
import { MapSelect } from '@/features/map-select/MapSelect';
import { useGame } from '@/store/game';

export default function App() {
  const screen = useGame((s) => s.screen);
  return screen === 'select' ? <MapSelect /> : <Shell />;
}
