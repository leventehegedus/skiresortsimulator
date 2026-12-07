# Method: rules as implemented

All numbers are in `src/lib/config.ts`. Tests: `src/lib/**/*.test.ts`, fixtures in `src/lib/__fixtures__/`.

- **Terrain** `terrain/elevation.ts`: port of `v5SampleElevation` on the 1600×1100 authored space. Gameplay field 210×145 = 0.34 raw + 0.66 smoothed (5×5 [1,4,6,4,1]), bilinear sampling.
- **Piste rating** `build/piste.ts`: steps ≤ 16 units; effective = 0.88 grade + 0.12 surface; blue ≤ 20, red ≤ 35, else black; steps above 45 cannot be built.
- **Costs** `build/costs.ts`, `build/actions.ts`: piste max(18k, km×72k); lift base + km×perKm; no refunds; purchases draw credit when cash is short.
- **Utilities** `utilities/network.ts`: reach 112 (built-in) / 78 (built) / line reach per asset; lift capacity scaled by power ratio.
- **Demand** `sim/demand.ts`, **finance** `sim/finance.ts`, **credit** `sim/credit.ts`, **weather and snow** `sim/weather.ts`, **satisfaction** `sim/satisfaction.ts`, **day step** `sim/day.ts` follow section 3C in order.
- **Progress** `progress/`: development tree purchase, 21 milestones, events, bus.
- **Social** `social/posts.ts`; **save** `save/schema.ts` (Zod, versioned, never throws).
- **Release 2 additions:** `sim/budgets.ts` (slider clamping), `sim/satisfaction.ts` (`satisfactionTerms` drive both the formula and the factors panel), `progress/milestones.ts` (`milestoneProgress`), upgrade multipliers in `config.upgrades`, operating-cost `costs.scale`, milestone `milestonePointsMult`.
