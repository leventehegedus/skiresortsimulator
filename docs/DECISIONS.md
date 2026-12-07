# Decisions

- **Golden terrain values** come from the reference's own `v5SampleElevation` code, cut out verbatim and run in Node's `vm`, not from a headless browser. Same code, same numbers. `scripts/golden-terrain.mjs`.
- **Map and progress content** (map presets, dev nodes, milestone copy) are generated from the reference by `scripts/extract-*.mjs` and then owned by `src/content/`.
- **Tailwind 3** (not 4) to keep the toolchain boring. shadcn/ui is added with the UI in Release 1 step 4.
- **Season day** is 1-based, `((day-1) % 160) + 1`, as in the reference; temperature and the late-season storm bonus (> 122) use it.
- **Piste rating** per step; a piste's overall rating is its hardest step. Grade uses the raw elevation grid, surface uses the smoothed field.
- **Satisfaction** is rounded once (step 6); penalties (step 7) are applied unrounded and clamped to 15..98.
- **Event activity** uses the day being simulated (fixes the reference's off-by-one).
- **Lift power demand** uses the table in section 3A for all 8 lift types (the reference had defaults for some).
- **Utility lines** store the `sourceId` that feeds them; a line near another line inherits its source. Removing a source removes every line with that id.
- **Node 22 LTS** is the target (`engines >=22`); local dev runs on newer Node without issue.
- **Checkpoint 1 decisions (approved):** upgrades now have real effects (utility_resilience ×1.18 power supply, electric_shuttles ×1.25 buses, park_maintenance ×0.8 park cost, station_architecture ×1.08 service boost, grooming ×1.15 capacity, mountain_festival gates festivals); snowmaking and smart_grid texts corrected; milestone DP ×2 (68 DP total vs 85 tree cost); operating costs scaled ×12 (`costs.scale`) because the spec formulas leave costs at ~3% of revenue.
- **Release 1 UI:** WebGL2 only (no WebGL1 fallback); route draft, selection rings and offline badges are drawn from `buildObjects` / overlay, not the game logic. Pick thresholds (24 / 17) are in map units. The rail shows only tools that work so far (Inspect, Pistes, Lifts, Snow, Services); Utilities, Parks, Events, Transport and Layers arrive with their releases. "Choose another mountain" sits in the map stage buttons for now and moves into the Utilities drawer in Release 2. Restaurant icon is `D` (the reference used a Chinese character).
- **Confirmed prototype defects:** 3E fix #1 (queue colour inside the size array in `liftModel3D`) and #3 (scale bar hardcoded to "2.2 km") exist in the reference. The port avoids #1 by construction (queue models arrive in Release 3) and computes the scale bar.
- **No phones (user decision, Release 2):** the app does not run below a short side of 560 css px; `DeviceGate` shows a message instead of mounting it. The 360 px quality bar and the 560 px breakpoint are dropped. Tablets stay supported (breakpoints 1050 / 820; touch placing, orbiting and pinch zoom remain).
