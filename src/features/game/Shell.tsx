import { useState } from 'react';
import { DraftBox } from '@/features/hud/DraftBox';
import { Drawer } from '@/features/hud/Drawer';
import { Rail } from '@/features/hud/Rail';
import { RightPanel } from '@/features/hud/RightPanel';
import { Toast } from '@/features/hud/Toast';
import { TopBar } from '@/features/hud/TopBar';
import { GameView } from './GameView';

export function Shell() {
  const [drawer, setDrawer] = useState(true);
  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden">
      <TopBar />
      <div className="relative flex min-h-0 flex-1">
        <Rail onToggleDrawer={() => setDrawer(true)} />
        {drawer && (
          <div className="absolute inset-y-0 left-[66px] z-30 flex min-[820px]:static">
            <Drawer />
            <button
              type="button"
              aria-label="Close panel"
              onClick={() => setDrawer(false)}
              className="h-10 w-10 bg-panel text-muted min-[820px]:hidden"
            >
              ×
            </button>
          </div>
        )}
        <div className="relative min-w-0 flex-1">
          <GameView />
          <DraftBox />
          <Toast />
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
        <RightPanel />
      </div>
    </div>
  );
}
