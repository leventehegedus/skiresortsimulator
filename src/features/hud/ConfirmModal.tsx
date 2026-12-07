import { useCallback } from 'react';
import { COPY } from '@/content/copy';
import { Modal } from './Modal';

/** "Are you sure?" dialog. The destructive button is deliberately not the default focus. */
export function ConfirmModal({
  body,
  yes,
  onYes,
  onNo,
  title = COPY.confirm.title,
}: {
  body: string;
  yes: string;
  onYes: () => void;
  onNo: () => void;
  title?: string;
}) {
  const close = useCallback(onNo, [onNo]);
  return (
    <Modal title={title} onClose={close}>
      <p className="mb-5 text-sm">{body}</p>
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onNo}
          className="rounded-lg bg-panel-3 px-4 py-2 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-ice"
        >
          {COPY.confirm.no}
        </button>
        <button
          type="button"
          onClick={onYes}
          className="rounded-lg bg-danger px-4 py-2 text-sm font-semibold text-bg focus-visible:outline focus-visible:outline-2 focus-visible:outline-danger"
        >
          {yes}
        </button>
      </div>
    </Modal>
  );
}
