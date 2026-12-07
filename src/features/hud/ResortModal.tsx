import { COPY } from '@/content/copy';
import { useGame } from '@/store/game';
import { NAME_MAX, renameResort, resortName } from '@/store/persist';
import { Modal } from './Modal';
import { SaveControls } from './SaveControls';
import { Satisfaction } from './Satisfaction';

export function ResortModal() {
  const { setModal, goHome, resortId } = useGame();
  return (
    <Modal title="Resort" onClose={() => setModal(null)}>
      {resortId && (
        <label className="mb-4 flex items-center gap-2 text-sm">
          {COPY.home.nameLabel}
          <input
            defaultValue={resortName(resortId)}
            maxLength={NAME_MAX}
            onBlur={(e) => renameResort(resortId, e.currentTarget.value)}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            className="rounded-lg border border-white/15 bg-panel-2 px-3 py-2"
          />
        </label>
      )}
      <div className="grid gap-6 sm:grid-cols-2">
        <Satisfaction />
        <div className="space-y-4">
          <SaveControls />
          <button
            type="button"
            onClick={goHome}
            className="w-full rounded-lg bg-panel-3 px-3 py-1.5 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-ice"
          >
            {COPY.home.myResorts}
          </button>
        </div>
      </div>
    </Modal>
  );
}
