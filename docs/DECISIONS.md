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
