import { useEffect, useState } from 'react';
import { DevModal } from '@/features/development/DevModal';
import { FinanceModal } from '@/features/finance/FinanceModal';
import { DraftBox } from '@/features/hud/DraftBox';
import { Drawer } from '@/features/hud/Drawer';
import { Rail } from '@/features/hud/Rail';
import { RightPanel } from '@/features/hud/RightPanel';
import { Toast } from '@/features/hud/Toast';
import { TopBar } from '@/features/hud/TopBar';
import { useGame } from '@/store/game';
import { CONFIG } from '@/lib/config';
import { GameView } from './GameView';

export function Shell() {
  const [drawer, setDrawer] = useState(() => window.innerWidth >= 1050);
  const [info, setInfo] = useState(false);
  const running = useGame((s) => s.running);
  const speed = useGame((s) => s.speed);
  const modal = useGame((s) => s.modal);
  // 1x = 5 s per day; 2x and 4x shorten the interval.
  useEffect(() => {
    if (!running) return;
    const id = setInterval(
      () => useGame.getState().tick(),
      (CONFIG.speeds.secondsPerDay * 1000) / speed,
    );
    return () => clearInterval(id);
  }, [running, speed]);
  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden">
      <TopBar />
      <div className="relative flex min-h-0 flex-1">
        <Rail onToggleDrawer={() => setDrawer(true)} />
        {drawer && (
          <div className="absolute inset-y-0 left-[66px] z-30 flex min-[1050px]:static">
            <Drawer />
            <button
              type="button"
              aria-label="Close panel"
              onClick={() => setDrawer(false)}
              className="h-10 w-10 bg-panel text-muted min-[1050px]:hidden"
            >
              ×
            </button>
          </div>
        )}
        <div
          className="relative min-w-0 flex-1"
          onPointerDownCapture={() => {
            // On tablets the panels overlay the map, so touching the map puts them away.
            if (window.innerWidth < 1050) {
              setDrawer(false);
              setInfo(false);
            }
          }}
        >
          <GameView />
          <DraftBox />
          <Toast />
          <button
            type="button"
            aria-expanded={info}
            onClick={() => setInfo(!info)}
            className="absolute right-3 top-20 z-30 rounded-lg bg-panel/90 px-3 py-1.5 text-sm min-[1050px]:hidden"
          >
            {info ? 'Hide info' : 'Resort info'}
          </button>
          {!drawer && (
            <button
              type="button"
              onClick={() => setDrawer(true)}
              className="absolute left-3 top-12 rounded-lg bg-panel/90 px-3 py-1.5 text-sm"
            >
              Open panel
            </button>
          )}
        </div>
        <RightPanel open={info} />
        {modal === 'finance' && <FinanceModal />}
        {modal === 'dev' && <DevModal />}
      </div>
    </div>
  );
}
