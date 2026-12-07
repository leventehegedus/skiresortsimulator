import { describe, expect, test } from 'vitest';
import { coverPurchase, drawAuto, drawManual, repay } from './credit';

describe('recovery credit', () => {
  test('manual draw only below 5m, tops up to 5m', () => {
    expect(drawManual({ funds: 5_000_000, creditDrawn: 0 })).toEqual({
      funds: 5_000_000,
      creditDrawn: 0,
    });
    expect(drawManual({ funds: 1_000_000, creditDrawn: 0 })).toEqual({
      funds: 5_000_000,
      creditDrawn: 4_000_000,
    });
  });
  test('auto draw below 1.5m tops up to 3m', () => {
    expect(drawAuto({ funds: 1_500_000, creditDrawn: 0 }).creditDrawn).toBe(0);
    expect(drawAuto({ funds: -200_000, creditDrawn: 0 })).toEqual({
      funds: 3_000_000,
      creditDrawn: 3_200_000,
    });
  });
  test('purchase draws ceil(cost + 2m - funds)', () => {
    expect(coverPurchase({ funds: 1_000_000, creditDrawn: 0 }, 500_000)).toEqual({
      funds: 1_000_000,
      creditDrawn: 0,
    });
    expect(coverPurchase({ funds: 1_000_000, creditDrawn: 0 }, 1_500_000.4)).toEqual({
      funds: 3_500_001,
      creditDrawn: 2_500_001,
    });
  });
  test('limit 120m refuses over-limit purchases', () => {
    expect(coverPurchase({ funds: 0, creditDrawn: 119_000_000 }, 5_000_000)).toBeNull();
  });
  test('repay 8% of positive profit, never more than owed', () => {
    expect(repay({ funds: 100, creditDrawn: 1000 }, 500)).toEqual({ funds: 60, creditDrawn: 960 });
    expect(repay({ funds: 100, creditDrawn: 10 }, 500)).toEqual({ funds: 90, creditDrawn: 0 });
    expect(repay({ funds: 100, creditDrawn: 1000 }, -50)).toEqual({
      funds: 100,
      creditDrawn: 1000,
    });
  });
});
