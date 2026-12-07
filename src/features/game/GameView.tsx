import { useCallback, useEffect, useRef, useState } from 'react';
import { MAPS } from '@/content/maps';
import { COPY } from '@/content/copy';
import { elevationAt } from '@/lib/terrain/elevation';
import { drawOverlay } from '@/render/overlay';
import {
  defaultCamera,
  orbit,
  pan,
  rayAt,
  resetCamera,
  zoomBy,
  type Camera,
} from '@/render/camera';
import { pickTerrain, sceneToMap } from '@/render/picking';
import { Renderer } from '@/render/renderer';
import { scaleBar } from '@/render/scale';
import { getTerrain } from '@/store/terrain';
import { useGame } from '@/store/game';

interface Cursor {
  x: number;
  y: number;
  e: number;
}

export function GameView() {
  const game = useGame((s) => s.game)!;
  const back = useGame((s) => s.backToSelect);
  const map = MAPS[game.mapId]!;
  const glRef = useRef<HTMLCanvasElement>(null);
  const ovRef = useRef<HTMLCanvasElement>(null);
  const camRef = useRef<Camera>(defaultCamera());
  const rendererRef = useRef<Renderer | null>(null);
  const [failed, setFailed] = useState(false);
  const [cursor, setCursor] = useState<Cursor | null>(null);
  const [bar, setBar] = useState({ px: 80, label: '' });
  const dirty = useRef(true);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef<{ moved: number; button: number; shift: boolean } | null>(null);

  const terrain = getTerrain(game.mapId);

  useEffect(() => {
    const canvas = glRef.current!;
    let renderer: Renderer;
    try {
      renderer = new Renderer(canvas);
    } catch (err) {
      console.error(err);
      setFailed(true);
      return;
    }
    rendererRef.current = renderer;
    renderer.setTerrain(terrain.mesh);
    const ctx = ovRef.current!.getContext('2d')!;
    let raf = 0;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      if (!dirty.current) return;
      dirty.current = false;
      const { w, h } = renderer.resize();
      renderer.draw(camRef.current);
      const ov = ovRef.current!;
      if (ov.width !== w || ov.height !== h) {
        ov.width = w;
        ov.height = h;
      }
      drawOverlay(ctx, camRef.current, map, terrain.mesh.heightAt, w, h);
      setBar(scaleBar(camRef.current, canvas.clientHeight));
    };
    frame();
    const ro = new ResizeObserver(() => {
      dirty.current = true;
    });
    ro.observe(canvas);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.dispose();
      rendererRef.current = null;
    };
  }, [terrain, map]);

  const set = (c: Camera) => {
    camRef.current = c;
    dirty.current = true;
  };

  const pickAt = useCallback(
    (clientX: number, clientY: number): Cursor | null => {
      const el = glRef.current!,
        r = el.getBoundingClientRect();
      const sx = ((clientX - r.left) / r.width) * el.width,
        sy = ((clientY - r.top) / r.height) * el.height;
      const { origin, dir } = rayAt(camRef.current, sx, sy, el.width, el.height);
      const hit = pickTerrain(origin, dir, terrain.mesh.heightAt);
      if (!hit) return null;
      const m = sceneToMap(hit[0], hit[2]);
      return { x: m.x, y: m.y, e: elevationAt(terrain.field, m.x, m.y) };
    },
    [terrain],
  );

  const onDown = (e: React.PointerEvent) => {
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    drag.current = { moved: 0, button: e.button, shift: e.shiftKey };
  };
  const onMove = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) {
      setCursor(pickAt(e.clientX, e.clientY));
      return;
    }
    const dx = e.clientX - prev.x,
      dy = e.clientY - prev.y;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (drag.current) drag.current.moved += Math.abs(dx) + Math.abs(dy);
    const h = glRef.current!.clientHeight;
    if (pointers.current.size >= 2) {
      // Pinch: compare distance between the two pointers before and after this move.
      const pts = [...pointers.current.values()],
        others = [...pointers.current.entries()]
          .filter(([id]) => id !== e.pointerId)
          .map(([, p]) => p);
      const o = others[0] ?? pts[0]!;
      const before = Math.hypot(prev.x - o.x, prev.y - o.y),
        after = Math.hypot(e.clientX - o.x, e.clientY - o.y);
      if (before > 0) set(zoomBy(camRef.current, after / before));
    } else if (drag.current?.shift) set(pan(camRef.current, dx, dy, h));
    else set(orbit(camRef.current, dx, dy));
  };
  const onUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (drag.current && drag.current.moved < 4 && drag.current.button === 0)
      setCursor(pickAt(e.clientX, e.clientY));
    if (pointers.current.size === 0) drag.current = null;
  };
  const onWheel = (e: React.WheelEvent) =>
    set(zoomBy(camRef.current, Math.exp(-e.deltaY * 0.0012)));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input,select,textarea')) return;
      const c = camRef.current;
      if (e.key === '+' || e.key === '=') set(zoomBy(c, 1.15));
      else if (e.key === '-') set(zoomBy(c, 1 / 1.15));
      else if (e.key === 'ArrowLeft') set(orbit(c, -20, 0));
      else if (e.key === 'ArrowRight') set(orbit(c, 20, 0));
      else if (e.key === 'ArrowUp') set(orbit(c, 0, -20));
      else if (e.key === 'ArrowDown') set(orbit(c, 0, 20));
      else if (e.key === '0') set(resetCamera());
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const changeMountain = () => {
    if (window.confirm(COPY.game.confirmChange)) back();
  };
  const fullscreen = () => {
    void document.documentElement.requestFullscreen?.();
  };
  const btn =
    'rounded-lg bg-[rgba(248,252,250,.88)] px-3 py-2 text-sm font-semibold text-[#294354] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice-strong';

  if (failed)
    return (
      <main className="grid min-h-screen place-items-center p-6 text-center">
        <p role="alert" className="max-w-md">
          {COPY.game.noWebgl}
        </p>
      </main>
    );

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#c7e0ef]">
      <canvas
        ref={glRef}
        className="absolute inset-0 h-full w-full touch-none"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onWheel={onWheel}
        onContextMenu={(e) => e.preventDefault()}
        aria-label={`${map.name} map`}
      />
      <canvas
        ref={ovRef}
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      />
      <div className="absolute left-3 top-3 flex flex-wrap gap-2 text-xs font-semibold text-[#294354]">
        <span className="rounded-full bg-[rgba(248,252,250,.88)] px-3 py-1">
          {map.name} · {map.region}
        </span>
        {cursor && (
          <span className="rounded-full bg-[rgba(248,252,250,.88)] px-3 py-1">
            {Math.round(cursor.e)} m
          </span>
        )}
      </div>
      <div className="absolute bottom-3 left-3 flex items-center gap-3 text-xs font-semibold text-[#294354]">
        <span className="rounded-full bg-[rgba(248,252,250,.88)] px-3 py-1">{COPY.game.hint}</span>
        <span aria-label={`Scale ${bar.label}`} className="flex flex-col items-start">
          <span
            style={{ width: bar.px }}
            className="h-1.5 border-x-2 border-b-2 border-[#294354]"
          />
          <span>{bar.label}</span>
        </span>
      </div>
      <div className="absolute bottom-3 right-3 flex gap-2">
        <button
          type="button"
          className={btn}
          aria-label={COPY.game.zoomOut}
          onClick={() => set(zoomBy(camRef.current, 1 / 1.25))}
        >
          −
        </button>
        <button
          type="button"
          className={btn}
          aria-label={COPY.game.zoomIn}
          onClick={() => set(zoomBy(camRef.current, 1.25))}
        >
          +
        </button>
        <button type="button" className={btn} onClick={() => set(resetCamera())}>
          {COPY.game.resetView}
        </button>
        <button type="button" className={btn} onClick={fullscreen}>
          {COPY.game.fullscreen}
        </button>
        <button type="button" className={btn} onClick={changeMountain}>
          {COPY.game.changeMountain}
        </button>
      </div>
    </main>
  );
}
