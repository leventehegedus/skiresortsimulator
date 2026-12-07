import { CONFIG, type EventKey } from '../config';
import type { GameState, ResortEvent } from '../types';

export const eventActiveOn = (e: ResortEvent, day: number): boolean =>
  !e.completed && day >= e.day && day < e.day + e.duration;

export function canScheduleEvent(unlocked: readonly string[], kind: EventKey): string | null {
  if (!unlocked.includes('event_management')) return 'Unlock the Resort event office first.';
  if (kind === 'festival' && !unlocked.includes('mountain_festival'))
    return 'Unlock the Mountain festival programme first.';
  if (kind === 'freestyle' && !unlocked.includes('park_competition'))
    return 'Freestyle competitions require Competition-grade park technology.';
  return null;
}

export function scheduleEvent(
  s: GameState,
  kind: EventKey,
  startIn: number,
  duration: number,
): { ok: true; state: GameState } | { ok: false; reason: string } {
  const err = canScheduleEvent(s.unlocked, kind);
  if (err) return { ok: false, reason: err };
  const r = CONFIG.eventRules;
  if (!(r.startOptions as readonly number[]).includes(startIn))
    return { ok: false, reason: 'Invalid start.' };
  if (duration < r.minDuration || duration > r.maxDuration)
    return { ok: false, reason: 'Invalid duration.' };
  const ev: ResortEvent = {
    id: s.nextId,
    kind,
    name: kind,
    day: s.day + startIn,
    duration,
    completed: false,
    attended: 0,
  };
  return { ok: true, state: { ...s, events: [...s.events, ev], nextId: s.nextId + 1 } };
}
export const cancelEvent = (s: GameState, id: number): GameState => ({
  ...s,
  events: s.events.filter((e) => e.id !== id || e.completed),
});
