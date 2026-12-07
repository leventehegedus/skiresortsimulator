import { useEffect, useState } from 'react';
import { DevModal } from '@/features/development/DevModal';
import { FinanceModal } from '@/features/finance/FinanceModal';
import { DraftBox } from '@/features/hud/DraftBox';
import { Drawer } from '@/features/hud/Drawer';
import { Rail } from '@/features/hud/Rail';
import { ConfirmModal } from '@/features/hud/ConfirmModal';
import { Modal } from '@/features/hud/Modal';
import { ResortModal } from '@/features/hud/ResortModal';
import { Toast } from '@/features/hud/Toast';
import { TopBar } from '@/features/hud/TopBar';
import { COPY } from '@/content/copy';
import { useGame } from '@/store/game';
import { CONFIG } from '@/lib/config';
import { GameView } from './GameView';

export function Shell() {
  const [drawer, setDrawer] = useState(() => window.innerWidth >= 1050);
  const running = useGame((s) => s.running);
  const speed = useGame((s) => s.speed);
  const modal = useGame((s) => s.modal);
  const pending = useGame((s) => s.pendingDelete);
  const game = useGame((s) => s.game);
  const notice = useGame((s) => s.notice);
  const closeNotice = useGame((s) => s.closeNotice);
  const pointChoice = useGame((s) => s.pointChoice);
  const closePointChoice = useGame((s) => s.closePointChoice);
  const branchFromChoice = useGame((s) => s.branchFromChoice);
  const moveFromChoice = useGame((s) => s.moveFromChoice);
  const cancelDelete = useGame((s) => s.cancelDelete);
  const confirmDelete = useGame((s) => s.confirmDelete);
  const delName = pending
    ? ((
        {
          piste: game?.pistes,
          lift: game?.lifts,
          cannon: game?.cannons,
          service: game?.services,
          park: game?.parks,
          source: game?.sources,
          line: game?.lines,
        }[pending.type] as { id: number; name?: string }[] | undefined
      )?.find((x) => x.id === pending.id)?.name ?? pending.type)
    : '';
  // Pinch over HUD panels must not zoom the whole page either.
  useEffect(() => {
    const stop = (e: WheelEvent) => e.ctrlKey && e.preventDefault();
    window.addEventListener('wheel', stop, { passive: false });
    return () => window.removeEventListener('wheel', stop);
  }, []);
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
    <div className="flex h-full w-full flex-col overflow-hidden">
      <TopBar />
      <div className="relative flex min-h-0 flex-1">
        <Rail onToggleDrawer={() => setDrawer(true)} />
        {drawer && (
          <div className="absolute inset-y-0 left-14 z-30 flex min-[1050px]:static">
            <Drawer />
            <button
              type="button"
              aria-label="Close panel"
              onClick={() => setDrawer(false)}
              className="h-10 w-10 bg-panel text-muted hover:text-ink"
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
            }
          }}
        >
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
        {modal === 'finance' && <FinanceModal />}
        {modal === 'dev' && <DevModal />}
        {modal === 'resort' && <ResortModal />}
        {notice && (
          <Modal title={notice.title} onClose={closeNotice}>
            <p role="alert" className="mb-5 text-sm">
              {notice.text}
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={closeNotice}
                className="rounded-xl bg-ice-strong px-6 py-2.5 text-sm font-semibold text-bg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice"
              >
                {COPY.notice.ok}
              </button>
            </div>
          </Modal>
        )}
        {pointChoice && (
          <Modal title={COPY.pointChoice.title} onClose={closePointChoice}>
            <p className="mb-3 text-sm">{COPY.pointChoice.body}</p>
            {pointChoice.locked && (
              <p className="mb-3 text-sm text-muted">{COPY.pointChoice.locked}</p>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={closePointChoice}
                className="rounded-lg bg-panel-3 px-4 py-2 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-ice"
              >
                {COPY.confirm.no}
              </button>
              <button
                type="button"
                disabled={pointChoice.locked}
                onClick={moveFromChoice}
                className="rounded-lg bg-panel-3 px-4 py-2 text-sm font-semibold disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ice"
              >
                {COPY.pointChoice.move}
              </button>
              <button
                type="button"
                onClick={branchFromChoice}
                className="rounded-lg bg-ice-strong px-4 py-2 text-sm font-semibold text-bg focus-visible:outline focus-visible:outline-2 focus-visible:outline-ice"
              >
                {COPY.pointChoice.branch}
              </button>
            </div>
          </Modal>
        )}
        {pending && (
          <ConfirmModal
            body={COPY.confirm.body(delName)}
            yes={COPY.confirm.yes}
            onYes={confirmDelete}
            onNo={cancelDelete}
          />
        )}
      </div>
    </div>
  );
}
