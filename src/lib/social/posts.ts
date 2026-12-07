import { CONFIG } from '../config';
import {
  HIGH_SAT_POST,
  LOW_SAT_POST,
  SOCIAL_AUTHORS,
  SOCIAL_POOLS,
  SOCIAL_TOPICS,
  type SocialCtx,
  type SocialTopic,
} from '@/content/social';
import type { Rng } from '../util';
import type { GameState } from '../types';

export interface SocialPost {
  id: string;
  topic: Exclude<SocialTopic, 'All'>;
  text: string;
  author: string;
  handle: string;
  initials: string;
  day: number;
  likes: number;
  minutesAgo: number;
  preview: boolean;
}
type Topic = Exclude<SocialTopic, 'All'>;
const TOPICS = SOCIAL_TOPICS.filter((t): t is Topic => t !== 'All');
const pick = <T>(xs: readonly T[], rng: Rng): T => xs[Math.floor(rng() * xs.length)]!;

export function socialContext(s: GameState, queueMin: number): SocialCtx {
  const lift = s.lifts[s.lifts.length - 1],
    svc = s.services[s.services.length - 1];
  return {
    pisteCount: s.pistes.length,
    pisteKm: s.pistes.reduce((a, p) => a + p.lengthKm, 0),
    condition: s.condition,
    lastLiftLabel: lift ? lift.kind : null,
    snowCm: s.snowCm,
    temp: s.weather.temp,
    lastServiceLabel: svc ? svc.kind : null,
    ticket: s.budgets.ticket,
    queueMin,
    hasUtilities: s.lines.length > 0 || s.sources.length > 2,
  };
}

function makePost(
  topic: Topic,
  text: string,
  day: number,
  sat: number,
  rng: Rng,
  preview: boolean,
): SocialPost {
  const a = pick(SOCIAL_AUTHORS, rng);
  return {
    id: Math.floor(rng() * 2 ** 32).toString(36),
    topic,
    text,
    author: a[0],
    handle: a[1],
    initials: a[2],
    day: Math.max(1, day),
    likes: Math.max(2, Math.round(4 + sat / 9 + rng() * 18)),
    minutesAgo: Math.floor(rng() * 55) + 1,
    preview,
  };
}
const cap = (posts: SocialPost[]) => posts.slice(0, CONFIG.feed.keep);

/** Three distinct template posts per topic, shown as suggested reactions before the first day. */
export function seedPosts(ctx: SocialCtx, sat: number, rng: Rng): SocialPost[] {
  const out: SocialPost[] = [];
  for (const t of TOPICS) {
    const texts = new Set<string>();
    const pool = SOCIAL_POOLS[t];
    for (
      let guard = 0;
      texts.size < Math.min(CONFIG.feed.seedPerTopic, pool.length) && guard < 50;
      guard++
    )
      texts.add(pick(pool, rng)(ctx));
    for (const text of texts) out.unshift(makePost(t, text, 1, sat, rng, true));
  }
  return cap(out);
}

/** 4 posts per day (Utilities only once a network exists), plus extras for very low or high satisfaction. */
export function dailyPosts(
  existing: SocialPost[],
  s: GameState,
  queueMin: number,
  rng: Rng,
): SocialPost[] {
  const ctx = socialContext(s, queueMin);
  const topics = TOPICS.filter((t) => t !== 'Utilities' || ctx.hasUtilities);
  const chosen: Topic[] = [];
  while (chosen.length < CONFIG.feed.perDay) {
    const t = pick(topics, rng);
    if (!chosen.includes(t)) chosen.push(t);
  }
  const fresh = chosen.map((t) =>
    makePost(t, pick(SOCIAL_POOLS[t], rng)(ctx), s.day - 1, s.satisfaction, rng, false),
  );
  if (s.satisfaction < 48)
    fresh.push(makePost('General', LOW_SAT_POST, s.day - 1, s.satisfaction, rng, false));
  if (s.satisfaction > 86)
    fresh.push(makePost('General', HIGH_SAT_POST, s.day - 1, s.satisfaction, rng, false));
  return cap([...fresh.reverse(), ...existing]);
}
export const visiblePosts = (posts: SocialPost[], topic: SocialTopic): SocialPost[] =>
  (topic === 'All' ? posts : posts.filter((p) => p.topic === topic)).slice(0, CONFIG.feed.show);
