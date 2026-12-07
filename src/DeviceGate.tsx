import { useEffect, useState, type ReactNode } from 'react';
import { COPY } from '@/content/copy';
import { isSupportedViewport } from '@/lib/device';

const ok = () => isSupportedViewport(window.innerWidth, window.innerHeight);

/** Renders children only on supported screens; the app is not mounted on phones. */
export function DeviceGate({ children }: { children: ReactNode }) {
  const [supported, setSupported] = useState(ok);
  useEffect(() => {
    const on = () => setSupported(ok());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  if (supported) return <>{children}</>;
  return (
    <main className="grid min-h-screen place-items-center p-8 text-center">
      <div role="alert" className="max-w-sm space-y-3">
        <h1 className="text-xl font-bold">{COPY.unsupported.title}</h1>
        <p className="text-muted">{COPY.unsupported.body}</p>
      </div>
    </main>
  );
}
