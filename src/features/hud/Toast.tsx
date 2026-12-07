import { useEffect } from 'react';
import { CONFIG } from '@/lib/config';
import { useGame } from '@/store/game';

export function Toast() {
  const toast = useGame((s) => s.toast);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => useGame.setState({ toast: null }), CONFIG.toastMs);
    return () => clearTimeout(t);
  }, [toast]);
  // The live region is always mounted so screen readers announce each new message.
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none absolute bottom-16 left-1/2 z-20 -translate-x-1/2"
    >
      {toast && (
        <div className="rounded-xl bg-panel-3 px-4 py-2 text-sm shadow-xl">{toast.text}</div>
      )}
    </div>
  );
}
