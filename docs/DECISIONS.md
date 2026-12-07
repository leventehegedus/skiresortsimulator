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
- **Release 2 UI:** under 1050 px (tablets) the drawer and the Resort-intelligence panel overlay the map, start closed, and close when the map is touched. `layers` is a tool (like Inspect, objects stay clickable). Layer styles: elevation, slope, aspect and environment recolour the ground; difficulty, lifts, services and crowding dim it and draw object overlays (wide pistes, rings, crowding tint); snowmaking, water and power tint it and highlight their objects. The weather label is a small threshold function in `lib/sim/weather.ts`.
- **Autosave** runs after each day, build/demolish and technology purchase (not after every slider move). Social posts are not part of the save; they regenerate in Release 3.

## Usability pass (after Release 2)

- **Free building.** `CONFIG.freeBuilding = true` makes every build cost 0 via `price()` in `src/lib/build/costs.ts`. Daily operating costs, credit and finance still run. Set the flag to `false` to restore prices; stored `cost` on objects follows the flag.
- **Multiple resorts.** Saves moved from one slot to an index (`alpine-architect-resorts`) plus one entry per resort (`alpine-architect-resort:<id>`). The old single slot is migrated on first home screen load. Resort names live in the index, not in `GameState`, so the save schema is unchanged.
- **Camera.** Left-drag orbits in every tool (same as Inspect); Shift-drag pans. Wheel zooms toward the cursor. `zoomMax` raised from the spec's 2.5 to 4 and the default zoom is 1.3 (bigger map). Reset view and Choose another mountain buttons removed; `0` still resets, "My resorts" is in the Resort modal.
- **Right panel removed.** Satisfaction, save/export/import and reset moved to the Resort modal. Inspector stays in the Inspect drawer. Pistes and Lifts drawers list built items with select and delete.
- **Delete asks first.** Every demolish (button, list, Delete key) goes through an in-app "Are you sure?" dialog.

## Visual language (restyle)

Restyled to match the reference site the user named: light theme (white `#fff`, ink `#212020`, accent blue `#254fa0`, grey `#dedede`), black hairline borders, near-square corners, black primary buttons. Body font Space Mono, self-hosted via `@fontsource/space-mono` (no network calls). The reference's heading face (halyard-micro, Adobe Fonts) is proprietary, so headings use a Helvetica Neue bold stack with the same -0.05em tracking. Done by remapping the Tailwind tokens in `tailwind.config.js`; the 3D scene colours are unchanged.

## Steepness limit

`CONFIG.piste.maxEffective = 40`: a route with any step above this effective gradient (%) is refused and a modal explains why (`notice` in the store); the draft stays so points can be undone. Limits set by the owner: blue ≤ 15, red ≤ 30, refusal above 40 (the spec had 25/40). The Slope layer bands and legend read the same config values. The rating fixture rows were re-derived for these limits. The steepest step on any current map is about 35 %, so black and the refusal remain rare to unreachable on the current terrain.

## Render detail +30%

`render.meshDetail = 1.3`: the terrain render grid is 1.3x finer per axis (273 x 189 cells, bilinear samples of the unchanged 210 x 145 gameplay field, so rules and picking stay consistent). `render.roundDetail = 1.3` raises segment counts of round parts and tower density by 1.3x; lift towers gained a cross-arm and stations a roof.

## Typeface and rail

Body font changed to Inter (self-hosted, sans-serif) instead of Space Mono. The tool rail uses SVG icons with a hover/focus tooltip; the accessible name stays the tool label. The top bar has a 'My resorts' button (saves, then returns to the resort list). Finishing a piste/lift keeps the current tool so several can be drawn in a row.

## Utility placement rules

A lift may only start (first point) within lift reach (56 units) of a power source or power line; a snow cannon may only be placed within cannon reach (45) of water. Both refusals open a popup (`notice` in the store) and are also enforced in `buildLift`/`buildCannon`. A cannon still also needs power to run (offline badge), as before; only water gates placement.

## One warning style

Every refusal or warning (cannot build, route limits, line without source, resort cannot open, credit, unlock, import errors) opens the same popup via `warn(title, text)` in the store; the texts live in `COPY.notice` and always say what is wrong and what to do. Toasts are only for confirmations (built, removed, saved, day summary).

## Construction cost report

The Finance modal has a "Construction costs" table (`src/lib/sim/construction.ts`): per category (pistes, lifts, snow cannons, services, snowparks, water and power) the count, what was paid and the list price, with each object's list price in an expandable row. Because building is free for now, "Paid" shows €0 and the list price shows what it would cost. Built-in sources are not listed.

## Naming utilities

Water pipes, power lines and utility sources can be renamed in the Inspector like pistes and lifts. `UtilityLine.name` is optional in the type and the save schema (no version bump); new lines are named "Water pipe 1", "Power line 2" and so on, older ones show the generic name until renamed.

## Editing lines, blinking selection, poles, import

- **Edit route** (water pipes and power lines): Inspector button loads the line into the route tool; undo trims it, clicks extend it, Finish replaces it (`editLine`, same id and name; only a price increase is charged; the new start must still reach a source). Other lines that were fed through it keep their stored source.
- **Selection:** a selected piste or lift keeps its own colours and blinks (450 ms) instead of turning yellow. The selected object's geometry is last in the buffer and the renderer skips it on the off phase.
- **Poles:** where a power line starts on another power line, a pole stands on the parent line and a short wire connects the branch to it (`junctions()` in `lib/utilities`, render only).
- **Import** lives on the resort list page ("Import ski resort"), adds the plan as a new saved resort and shows an inline error for invalid files. The in-game Resort modal no longer has Import.

`render.camera.zoomMax` raised to 10 (was 4, spec 2.5) so the player can get right down to the slopes.

## Offline reasons and moving

The Inspector explains why a lift, snow cannon or service is offline (`offlineReasons` in `lib/utilities`: what is missing and within how many metres) and offers Move for cannons, services and snowparks: click Move, then a spot on the map (Esc cancels). Moving is free; a cannon must still land next to water. Lifts and sources are not movable (a lift is a route; demolish and rebuild instead).

## Piste rules

A piste must start at the top station of a lift (within `piste.connectReach` = 80 units), must end at another piste or at a lift's bottom station, and no step may climb more than `piste.maxUphill` = 5 % (measured on the smoothed field, since the raw terrain is too noisy for a drawn line). The first click is refused with a popup when it is not at a lift top; the other two checks run on Finish. On level ground (under 1 m between a lift's ends) either end counts as top and bottom. The starter resort places its piste directly so the test scenario does not depend on these rules per map.

## Winter scene, forest and lift model

- **Winter terrain:** the ground is snow, tinted bluish in forests and near the snowline; the Slope layer shows blue, red, black and purple (not buildable) bands from the piste limits.
- **Trees:** small snow-dusted conifers on the map's forest areas (`render/trees.ts`, deterministic hashed grid, below the snowline, clear of pistes and lifts), in their own static buffer rebuilt only when pistes or lifts change.
- **Scale:** 3D buildings are drawn at `render.objectScale` = 0.4 of their old size, and the scale bar goes down to 10 m, so a station no longer looks as wide as the "1 km" bar. The map is 70 km wide, so true size would make buildings invisible; sizes are still exaggerated.
- **Lifts:** towers with cross-arms, two cables fixed to the cross-arms with a slight sag, chairs hanging along the cables, stations with roofs.
