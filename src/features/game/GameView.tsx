import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getMap } from '@/content/mapLookup';
import { COPY } from '@/content/copy';
import { findObjectAt } from '@/lib/build/select';
import { elevationAt } from '@/lib/terrain/elevation';
import { cannonHasUtilities, liftUnpoweredEnds, serviceWorks } from '@/lib/utilities/network';
import type { V3 } from '@/render/math';
import { snowDepthAt } from '@/lib/progress/snow';
import { CONFIG } from '@/lib/config';
import { buildAnimated, type Motion } from '@/render/animate';
import { daylight, operation } from '@/lib/sim/clock';
import { buildObjects } from '@/render/objects';
import { buildTrees } from '@/render/trees';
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
import { mapToScene, pickTerrain, sceneToMap } from '@/render/picking';
import { Renderer } from '@/render/renderer';
import { scaleBar } from '@/render/scale';
import { weatherLabel } from '@/lib/sim/weather';
import { getMesh, getTerrain, layerStyle } from '@/store/terrain';
import { useGame } from '@/store/game';

const BLINK_MS = 450;

interface Cursor {
  x: number;
  y: number;
  e: number;
}

export function GameView() {
  const game = useGame((s) => s.game)!;
  const tool = useGame((s) => s.tool);
  const draft = useGame((s) => s.draft);
  const editingRoute = useGame((s) => s.editingRoute);
  const selected = useGame((s) => s.selected);
  const layer = useGame((s) => s.layer);
  const map = getMap(game.mapId)!;
  const glRef = useRef<HTMLCanvasElement>(null);
  const ovRef = useRef<HTMLCanvasElement>(null);
  const camRef = useRef<Camera>(defaultCamera());
  const rendererRef = useRef<Renderer | null>(null);
  const [failed, setFailed] = useState(false);
  const [cursor, setCursor] = useState<Cursor | null>(null);
  const [bar, setBar] = useState({ px: 80, label: '' });
  const dirty = useRef(true);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef<{ moved: number; button: number; shift: boolean; touch: boolean } | null>(
    null,
  );
  const terrain = getTerrain(game.mapId);

  // Objects without power or water connections get a marker on the overlay.
  const offline = useMemo<V3[]>(() => {
    const pts: V3[] = [];
    const add = (x: number, y: number) => {
      const [sx, sz] = mapToScene(x, y);
      pts.push([sx, (terrain.mesh.heightAt(sx, sz) ?? 0) + 2.2, sz]);
    };
    for (const l of game.lifts) for (const p of liftUnpoweredEnds(game, l.points)) add(p.x, p.y);
    for (const c of game.cannons) if (!cannonHasUtilities(game, c)) add(c.x, c.y);
    for (const s of game.services) if (!serviceWorks(game, s)) add(s.x, s.y);
    return pts;
  }, [game, terrain]);
  const offlineRef = useRef(offline);
  offlineRef.current = offline;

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
    renderer.setTerrain(
      getMesh(useGame.getState().game!.mapId, layerStyle(useGame.getState().layer)),
    );
    const geo = buildObjects(
      useGame.getState().game!,
      useGame.getState().draft,
      useGame.getState().selected,
      terrain.mesh.heightAt,
      useGame.getState().layer,
    );
    renderer.setObjects(geo.vertices, geo.blinkFrom);
    const ctx = ovRef.current!.getContext('2d')!;
    let raf = 0;
    let lastOn = true;
    // Chairs and skiers move only while the simulation runs and the resort is open.
    const motion: Motion = { chair: 0, skier: 0 };
    let lastT = performance.now(),
      lastDark = -1,
      lastOpen = false;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const now = performance.now(),
        dt = Math.min(0.1, (now - lastT) / 1000);
      lastT = now;
      const st = useGame.getState(),
        gm = st.game!;
      const op = operation(gm);
      const dark = 1 - daylight(gm.day, gm.hour);
      const moving = st.running && op.open;
      if (moving) {
        motion.chair = (motion.chair + dt * st.speed * CONFIG.anim.chairSpeed) % 1;
        motion.skier = (motion.skier + dt * st.speed * CONFIG.anim.skierSpeed) % 1;
        dirty.current = true;
      }
      if (Math.abs(dark - lastDark) > 0.01 || op.open !== lastOpen) {
        lastDark = dark;
        lastOpen = op.open;
        dirty.current = true;
      }
      // The selected piste or lift blinks: redraw whenever the on/off phase flips.
      const on = !renderer.blinks || Math.floor(performance.now() / BLINK_MS) % 2 === 0;
      if (on !== lastOn) {
        lastOn = on;
        dirty.current = true;
      }
      if (!dirty.current) return;
      dirty.current = false;
      const { w, h } = renderer.resize();
      renderer.setAnimated(buildAnimated(gm, terrain.mesh.heightAt, motion, op.open).vertices);
      renderer.draw(camRef.current, on, dark);
      const ov = ovRef.current!;
      if (ov.width !== w || ov.height !== h) {
        ov.width = w;
        ov.height = h;
      }
      drawOverlay(ctx, camRef.current, map, terrain.mesh.heightAt, w, h, offlineRef.current);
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

  useEffect(() => {
    // Building with power: a blinking arrow marks where a power line or lift may start.
    const arrows =
      (tool === 'powerLine' || tool === 'lift') && draft.length === 0
        ? game.sources.filter((x) => x.kind === 'power')
        : [];
    const picked =
      editingRoute && editingRoute.index !== null ? (draft[editingRoute.index] ?? null) : null;
    const geo = buildObjects(
      game,
      draft,
      selected,
      terrain.mesh.heightAt,
      layer,
      arrows,
      (p) => snowDepthAt(game, terrain.field, p),
      picked,
    );
    rendererRef.current?.setObjects(geo.vertices, geo.blinkFrom);
    dirty.current = true;
  }, [game, draft, selected, terrain, layer, tool, editingRoute]);

  // Forest: rebuilt only when the map or the pistes/lifts it must keep clear of change.
  useEffect(() => {
    rendererRef.current?.setTrees(
      buildTrees(map, terrain.field, terrain.mesh.heightAt, [
        ...game.pistes.map((p) => p.points),
        ...game.lifts.map((l) => l.points),
      ]).vertices,
    );
    dirty.current = true;
  }, [map, terrain, game.pistes, game.lifts]);

  // Re-colour the ground when the layer changes.
  useEffect(() => {
    rendererRef.current?.setTerrain(getMesh(game.mapId, layerStyle(layer)));
    dirty.current = true;
  }, [layer, game.mapId, terrain]);

  const set = (c: Camera) => {
    camRef.current = c;
    dirty.current = true;
  };

  const hitAt = useCallback(
    (cam: Camera, clientX: number, clientY: number) => {
      const el = glRef.current!,
        r = el.getBoundingClientRect();
      const sx = ((clientX - r.left) / r.width) * el.width,
        sy = ((clientY - r.top) / r.height) * el.height;
      const { origin, dir } = rayAt(cam, sx, sy, el.width, el.height);
      return pickTerrain(origin, dir, terrain.mesh.heightAt);
    },
    [terrain],
  );
  const pickAt = useCallback(
    (clientX: number, clientY: number): Cursor | null => {
      const hit = hitAt(camRef.current, clientX, clientY);
      if (!hit) return null;
      const m = sceneToMap(hit[0], hit[2]);
      return { x: m.x, y: m.y, e: elevationAt(terrain.field, m.x, m.y) };
    },
    [terrain, hitAt],
  );

  /** Zooms keeping the ground point under the cursor fixed. */
  const zoomAt = (factor: number, clientX: number, clientY: number) => {
    const c0 = camRef.current,
      c1 = zoomBy(c0, factor);
    const a = hitAt(c0, clientX, clientY),
      b = hitAt(c1, clientX, clientY);
    set(
      a && b
        ? { ...c1, target: [c1.target[0] + a[0] - b[0], c1.target[1], c1.target[2] + a[2] - b[2]] }
        : c1,
    );
  };

  const onDown = (e: React.PointerEvent) => {
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    drag.current = {
      moved: 0,
      button: e.button,
      shift: e.shiftKey,
      touch: e.pointerType === 'touch',
    };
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
    const d = drag.current;
    if (d) d.moved += Math.abs(dx) + Math.abs(dy);
    const h = glRef.current!.clientHeight;
    if (pointers.current.size >= 2) {
      const o = [...pointers.current.entries()].find(([id]) => id !== e.pointerId)?.[1] ?? prev;
      const before = Math.hypot(prev.x - o.x, prev.y - o.y),
        after = Math.hypot(e.clientX - o.x, e.clientY - o.y);
      // Two fingers: pinch zooms, the midpoint drags the map.
      let c = camRef.current;
      if (before > 0) c = zoomBy(c, after / before);
      set(pan(c, dx / 2, dy / 2, h));
      return;
    }
    if (!d) return;
    // Same in every tool: drag orbits, Shift-drag pans.
    if (d.shift) set(pan(camRef.current, dx, dy, h));
    else set(orbit(camRef.current, dx, dy));
  };
  const onUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    const d = drag.current;
    if (d && d.moved < 6 && d.button === 0 && pointers.current.size === 0) {
      const c = pickAt(e.clientX, e.clientY);
      setCursor(c);
      if (c) {
        const st = useGame.getState();
        if ((st.tool === 'select' || st.tool === 'layers') && !st.moving && !st.editingRoute)
          st.select(findObjectAt(st.game!, { x: c.x, y: c.y }));
        else st.click({ x: c.x, y: c.y });
      }
    }
    if (pointers.current.size === 0) drag.current = null;
  };
  // Native, non-passive listeners: React's onWheel is passive and cannot stop browser page zoom
  // (trackpad pinch arrives as ctrl+wheel; Safari uses gesture events).
  const zoomAtRef = useRef(zoomAt);
  zoomAtRef.current = zoomAt;
  useEffect(() => {
    const el = glRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const k = e.ctrlKey ? 0.01 : 0.002; // pinch deltas are small, so scale them up
      zoomAtRef.current(Math.exp(-e.deltaY * k), e.clientX, e.clientY);
    };
    const stop = (e: Event) => e.preventDefault();
    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('gesturestart', stop);
    el.addEventListener('gesturechange', stop);
    return () => {
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('gesturestart', stop);
      el.removeEventListener('gesturechange', stop);
    };
  }, [failed]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input,select,textarea')) return;
      const c = camRef.current,
        st = useGame.getState();
      if (e.key === '+' || e.key === '=') set(zoomBy(c, 1.15));
      else if (e.key === '-') set(zoomBy(c, 1 / 1.15));
      else if (e.key === 'ArrowLeft') set(orbit(c, -20, 0));
      else if (e.key === 'ArrowRight') set(orbit(c, 20, 0));
      else if (e.key === 'ArrowUp') set(orbit(c, 0, -20));
      else if (e.key === 'ArrowDown') set(orbit(c, 0, 20));
      else if (e.key === '0') set(resetCamera());
      else if (e.key === 'Enter') st.finishDraft();
      else if (e.key === 'Escape') {
        if (st.moving) useGame.setState({ moving: null });
        else if (st.draft.length) st.cancelDraft();
        else if (st.tool !== 'select') st.setTool('select');
        else st.select(null);
      } else if (e.key === 'Delete' || e.key === 'Backspace') st.requestDelete();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const fullscreen = () => {
    void document.documentElement.requestFullscreen?.();
  };
  const btn =
    'rounded-lg bg-white/90 border border-ink/20 px-3 py-2 text-sm font-semibold text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice-strong';

  if (failed)
    return (
      <div className="grid h-full place-items-center p-6 text-center">
        <p role="alert" className="max-w-md">
          {COPY.game.noWebgl}
        </p>
      </div>
    );

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#c7e0ef]">
      <canvas
        ref={glRef}
        className="absolute inset-0 h-full w-full touch-none"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onContextMenu={(e) => e.preventDefault()}
        aria-label={`${map.name} map`}
      />
      <canvas
        ref={ovRef}
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      />
      <div className="pointer-events-none absolute left-3 top-3 flex max-w-[calc(100%-6rem)] flex-wrap gap-2 text-xs font-semibold text-ink">
        <span className="rounded-full bg-white/90 border border-ink/20 px-3 py-1">
          {map.name} · {map.region}
        </span>
        <span className="rounded-full bg-white/90 border border-ink/20 px-3 py-1">
          {weatherLabel(game.weather)} · {game.weather.temp.toFixed(1)} °C · wind{' '}
          {game.weather.wind} km/h · snow {Math.round(game.snowCm)} cm
        </span>
        {cursor && (
          <span className="rounded-full bg-white/90 border border-ink/20 px-3 py-1">
            {Math.round(cursor.e)} m
          </span>
        )}
      </div>
      <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-end justify-between gap-2">
        <div className="flex min-w-0 max-w-full items-end gap-3 text-xs font-semibold text-ink">
          <span className="rounded-2xl bg-white/90 border border-ink/20 px-3 py-1">
            {COPY.tools[tool].hint}
          </span>
          <span className="hidden rounded-2xl bg-white/90 border border-ink/20 px-3 py-1 md:inline">
            {COPY.game.hint}
          </span>
          <span aria-label={`Scale ${bar.label}`} className="flex shrink-0 flex-col items-start">
            <span style={{ width: bar.px }} className="h-1.5 border-x-2 border-b-2 border-ink" />
            <span>{bar.label}</span>
          </span>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            className={btn}
            aria-label={COPY.game.rotateLeft}
            onClick={() => set(orbit(camRef.current, -40, 0))}
          >
            ⟲
          </button>
          <button
            type="button"
            className={btn}
            aria-label={COPY.game.rotateRight}
            onClick={() => set(orbit(camRef.current, 40, 0))}
          >
            ⟳
          </button>
          <button
            type="button"
            className={btn}
            aria-label={COPY.game.tiltUp}
            onClick={() => set(orbit(camRef.current, 0, -20))}
          >
            ↥
          </button>
          <button
            type="button"
            className={btn}
            aria-label={COPY.game.tiltDown}
            onClick={() => set(orbit(camRef.current, 0, 20))}
          >
            ↧
          </button>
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
          <button type="button" className={btn} onClick={() => set(defaultCamera())}>
            {COPY.game.resetView}
          </button>
          <button type="button" className={btn} onClick={fullscreen}>
            {COPY.game.fullscreen}
          </button>
        </div>
      </div>
    </div>
  );
}
