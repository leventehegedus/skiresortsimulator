import { describe, expect, test } from 'vitest';
import { seededRng } from '../util';
import { newGame } from '../state';
import { dailyPosts, seedPosts, socialContext, visiblePosts } from './posts';

describe('social feed', () => {
  const s = newGame('hochgrat');
  test('seeds 3 per topic', () => {
    const posts = seedPosts(socialContext(s, 0), 64, seededRng(1));
    expect(posts).toHaveLength(27);
    expect(posts.every((p) => p.preview)).toBe(true);
  });
  test('4 per day, 5 on extremes; keeps 72; shows 16', () => {
    let posts = seedPosts(socialContext(s, 0), 64, seededRng(1));
    expect(dailyPosts(posts, s, 0, seededRng(2)).length).toBe(31);
    expect(dailyPosts([], { ...s, satisfaction: 40 }, 0, seededRng(3))).toHaveLength(5);
    expect(dailyPosts([], { ...s, satisfaction: 90 }, 0, seededRng(3))).toHaveLength(5);
    for (let i = 0; i < 30; i++) posts = dailyPosts(posts, s, 0, seededRng(i));
    expect(posts).toHaveLength(72);
    expect(visiblePosts(posts, 'All')).toHaveLength(16);
  });
  test('no Utilities posts before a network exists', () => {
    const posts = dailyPosts([], s, 0, seededRng(5));
    expect(posts.some((p) => p.topic === 'Utilities')).toBe(false);
  });
});
