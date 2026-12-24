# Adventurer’s Dice performance review

## New finishes and tray lighting, December 23, 2026

Cloud Nine, Druid’s Grove, Fairy Rainbow, Brewer’s Dice, Opal and Tron project light onto the tray. WebGL 2 now draws their footprints in a single instanced pass. Leopard Print needs no light pass. WebGL 1 retains individual patches. A twelve-sided outline cuts about 20% of the original square footprint while covering the full circle of light. Dice above the reach of their light skip the pass. Settled dice reuse their coordinates and only upload brightness or rainbow phase when it changes.

An offscreen OpenGL ES 3 comparison used the production lighting shaders with three and 32 overlapping patches at varying heights. For each of the six illuminated finishes, the light pass dropped from three or 32 draws to one. Sorting the instances by depth kept every RGBA channel within one step out of 255 of the individual draws. The comparison covers the projected light only. It excludes physics, shadows, particles and the face shader. A separate mixed tray check rendered all seven shapes and finishes, including three pulse positions for Tron. The browser preview timed out. Phone frame rate and battery use remain unmeasured.

Run `node scripts/idle-profile.mjs` to repeat the scheduler check. The 390 × 660 virtual tray produced the following counts over five minutes with no callbacks left pending.

| Finish | 3 dice, redraws | 32 dice, redraws | Last redraw with 32 dice |
| --- | ---: | ---: | ---: |
| Cloud Nine, Druid’s Grove, Fairy Rainbow, Opal and Tron, each | 56 | 20 | 5.02 s |
| Brewer’s Dice | 47 | 29 | 2.42 s |
| Leopard Print | 0 | 0 | None |

Open `scripts/light-profile.html` from the repository server to compare the two light paths with full dice, including a stationary pose with cached shadows and a rotated pose with updated shadows.

## Animated dice and idle power, December 23, 2026

Eight materials kept requesting full tray redraws indefinitely after the dice stopped. Starfield, Storm Glass, Molten Core, Electronics, Necromancy, Black Hole, Sunburst and Radioactive all followed the same schedule. The cost increased with the number of dice, including the patches of light on the tray.

### Five minutes with a visible, untouched tray

| Tray | Finish | Redraws in version 26 | Redraws after change | Last redraw after change |
| --- | --- | ---: | ---: | ---: |
| 390 × 660, 3 dice | Each of the eight above | 2,571 | 56 | 8.02 s |
| 390 × 660, 32 dice | Each of the eight above | 1,285 | 20 | 5.02 s |
| 390 × 660, 3 dice | Liquid Magic | 72 | 47 | 2.35 s |
| 390 × 660, 32 dice | Liquid Magic | 72 | 29 | 2.42 s |
| 390 × 660, 3 or 32 dice | Gold | 0 | 0 | None |
| 1280 × 800, 3 dice | Each of the eight above | 2,571 | 124 | 15.02 s |

Run `node scripts/idle-profile.mjs` with an optional path to a second checkout to reproduce either side of the comparison. The baseline is GitHub commit `5c651f2`. The columns report width, dice count, material, redraw requests by 60 and 300 seconds, last redraw in milliseconds and callbacks still queued. The test drives the production animation scheduler with a virtual 60 Hz clock and excludes the initial layout. All cases finished with zero pending callbacks. These counts measure scheduled work only. They exclude GPU time, battery drain, sensor power and the cost of active throws.

### Changes and remaining power use

- The mobile animation budget is eight seconds, or five with more than ten dice. Desktop budgets are fifteen and eight seconds. The interior slows over the final two seconds, lightning fades and the tray keeps its full-resolution resting frame. A roll, layout change, new material or return to the tray wakes it. Hidden and covered trays stop scheduling interior redraws.
- On mobile, particles left over after a throw draw at most once every 32 ms. Throw physics and landing values are unchanged. Audio suspends 800 ms after the last sound and completed tally, or immediately on mute or when hidden.
- Shake detection still needs sensor readings while a playable tray is visible. The app stops listening when hidden, covered or empty and remembers a manual opt-out. The two idle hints run once per idle period using CSS. Neither requires a WebGL frame.

### Hardware follow-up

For a browser check, serve the repository root and open `scripts/idle-render.html`. Keep it visible for both Storm Glass samples. Check for zero further redraws after ten seconds. For battery measurements, compare repeated five-minute idle runs on the same phone at fixed brightness and refresh rate. Test shake on and off separately, then repeat with the app in the background. Record OS energy readings alongside frame counts and check that a subsequent roll restores animation and audio.

## Material and mobile rendering audit, December 23, 2026

The baseline was GitHub commit `0eac1c0`. The earlier tables below describe earlier releases.

### Findings and changes

- **Draw calls.** Grouping adjacent triangles still required 21 draws per d20 in each of the color and shadow passes. WebGL 2 now reads engraved labels from independent layers in one texture. Dice of a given shape share the same shader material and texture until the last instance leaves the tray or the theme changes. One die takes one draw per pass. A glowing die still has its own patch of light on the tray. WebGL 1 and unreadable source images retain the grouped fallback.
- **Lighting.** Polished, glowing and special finishes previously scanned every face plane per fragment to find the nearest edge. The renderer now computes adjacent plane distances once on each supported shape and interpolates them. Refraction and leather stitching retain the full plane data they need. The shader skips drawing a light patch that cannot reach the tray. Particle-only frames reuse the last shadow map.
- **Texture memory.** The library generated a duplicate set of face canvases for its face-swapping API. The roller uses physical rotation and never addresses that set. Limiting creation to the referenced range reduced cache entries from 148 to 82 across all seven shapes. That avoids 33 MiB of raw RGBA canvas data (83 to 50 MiB). This is a dimension-based estimate for the factory cache, not a measurement of total memory. Layer packing adds a CPU buffer and a GPU texture per active shape, typically two bytes per texel plus GPU mipmaps. Patina uses four bytes per texel.
- **Mobile fill cost.** On trays with a short side up to 600 CSS pixels and at least 12 visible dice, motion starts at up to 1.5× resolution. This reduces pixels by 43.75% compared with 2×. Sustained slow frames can lower it further. The final draw restores full resolution, capped at 2× as before. Motion and tally buffers target at most 1.8 million pixels, with a floor of one pixel per CSS pixel on dense screens. Large tallies cap their own overlay at 1.5×. The score, physical motion and random results are independent of these changes.

### Publishing and cache verification

A returning browser initially mixed a cached dependency with the new entry script despite a changed URL query. The static release uses content hashes in bundle filenames. The required application and shared engine load in two requests (234,630 gzip bytes) instead of 46 (254,220 gzip bytes for the revised unbundled source). A third request adds particles only when needed. The two previous entry URLs import the current bundle for visitors with older HTML. Source files in `dist/` stay directly runnable. Install build dependencies with `npm ci`. Run `node scripts/version-assets.mjs` after source edits, then `npm run build` to produce the ignored `build/` directory for hosting. Rebuild before local site previews and deployment.

### Paired WebGL measurements

32 d20s with shadows at 390 × 660 CSS pixels in cloud Chrome. Each row compares the prior grouped path to the layered path in the same session. Times are medians in milliseconds over nine poses after two warmup frames.

| Finish | Draws at 2× | CPU submission at 2× | Render through readback at 2× | New motion at 1.5× through readback |
| --- | ---: | ---: | ---: | ---: |
| Emerald | 1,345 → 65 | 13.1 → 1.2 | 647.7 → 511.5 | 326.5 |
| Starfield | 1,377 → 97 | 12.1 → 3.1 | 821.4 → 580.9 | 301.6 |
| Gold | 1,345 → 65 | 8.7 → 1.4 | 678.3 → 245.2 | 168.0 |
| Stormglass | 1,377 → 97 | 19.4 → 1.9 | 1,326.5 → 509.9 | 392.6 |

Both paths drew the same triangle counts. For all four finishes, each of the 4,118,400 color and alpha channels differed by at most one step out of 255 in both the face-up and rotated comparisons. The harness deliberately blocks on a one-pixel readback for timing. It excludes physics, particles, texture preparation, UI and browser scheduling between frames. The first exploratory Emerald pass had slower readback with layers (454.7 to 634.9 ms) despite faster submission. Cloud timings varied substantially, so use the draw counts and image checks as the reproducible results. These timings are not phone frame rates. Test real mobile GPU frame pacing, first-use texture packing and heat before drawing conclusions about battery use.

The comparison harness is `scripts/render-profile.html`. Run from the repository root using the local server instructions below. The profile is excluded from the published application.

Reviewed December 22, 2026. Baseline commit `5f46154` in the GitHub repository.

## Initial audit measurements

| Metric | Before | After |
| --- | ---: | ---: |
| Required JavaScript, source bytes | 1,309,741 | 849,387 |
| Required JavaScript, gzip bytes | 359,984 | 248,363 |
| JavaScript including particle effects, gzip bytes | 359,984 | 268,089 |
| Required modules | 22 | 42 |
| Largest script, lines | 6,421 | 472 |
| Largest application script, lines | 280 | 199 |
| Preview of 69,993 dice, median ms | 0.408 | 0.110 |
| Random draw of 69,993 dice, median ms | 2.266 | 1.884 |

The local Node 24 benchmark follows imports from the app entry point and compresses each module separately. Effects add two modules for a theme with particles. Measurements exclude audio, images, CSS, network latency and browser rendering. Timings cover result generation only, using seven groups of 9,999 dice, ten warmups and eleven timed batches. Only 32 physical dice appear on screen. Times vary by machine and run.

## Findings and fixes

1. **Duplicate full-scene renders during motion.** Physics and particles independently rendered the same scene. The throw and spacing loops now advance particles before drawing once per frame. A separate loop runs only for a remaining particle tail. The renderer uses the existing WebGL capabilities and releases point buffers, material and texture when the effect ends.
2. **Duplicate Three.js runtime.** Dice Box embedded a second copy of Three r143. Dice Box, Nebula and the app now share one copy. The shader split preserves all 137 original shader strings. The page preloads the graphics and physics engines. A slow effects download can skip particles for the first throw while the dice continue moving.
3. **Repeated allocations and redraws.** Matching shapes keep their meshes, materials and bodies across throws. Removing a die avoids the vendor clear routine's empty render and delayed redraw. A 32-die regression test checks 30 repeat preparations, including transitions out of held mode. Changing a theme releases old face textures even after removing the associated shapes.
4. **Growing collision state.** Rebuilding the walls registered three more contact pairs each time. Moving the existing walls preserves five boundaries and three pairs across 100 resize updates.
5. **Unnecessary UI work.** The picker creates its 65 options on first use. Hit testing projects unique vertices. Large previews fill placeholders directly and limit shape construction to visible dice. Results track the number rolled incrementally. The tally batches scroll adjustments for simultaneous arrivals.

## Result integrity

The existing random sampler selects the value. Previously the tray could show another number at rest before rotating to the sampled face. The controller guides rotation during the tumble. The initial implementation locked every face about 0.55 seconds after launch. That could stop rotation in midair. The updated controller uses each die’s height and downward velocity to start braking near the floor. It varies the braking interval from 0.38 to 0.62 seconds with the die’s spin and lateral speed. Strong early rebounds can restart free flight. A safety limit starts the final approach after 0.95 seconds. The normal completion check requires 75 ms near the floor at low speed with every face stable. If a pile prevents settling, the timeout still waits for all faces to finish rotating. Any spacing adjustment only translates the dice. Tests check every face, the inverted d4 convention, percentile tens and units, continued collisions and a second shake. Browser checks covered full throws, single rerolls, a percentile reroll, theme switching, clearing and history.

## Code ownership

- `app.js` coordinates the roll lifecycle. Count controls, audio controls, history and score selection live in separate modules.
- `dice-3d.js` coordinates the tray. The pool owns mesh lifetime and body preparation. Tray layout owns viewport and wall updates. Throw physics integrates motion, tumble controls orientation, and landing controls final placement.
- Tally layout and sequencing are separate from canvas drawing. Material construction is separate from shader source.
- The vendor directory holds generated libraries and shader modules. Keep their license files. The line limit test includes vendor code, application code, tools and tests.

## Follow-up on large throws

The renderer previously issued one draw per triangle for both the main view and shadows. The factory's d20 has 20 face triangles and 96 bevel triangles. Combining adjacent ranges with the same material reduces the d20 to 21 draws per pass. It preserves vertex order, UVs, face IDs, collision shapes and shadow resolution. Each shared geometry is processed once.

| 32 d20s with shadows | Original at 2× | Grouped at 2× | Grouped at 1× during slow motion frames |
| --- | ---: | ---: | ---: |
| Emerald draw calls | 7,425 | 1,345 | 1,345 |
| Emerald render and readback | 229.6 ms | 118.1 ms | 67.3 ms |
| Starfield draw calls | 7,457 | 1,377 | 1,377 |
| Starfield render and readback | 251.5 ms | 141.2 ms | 74.8 ms |

These are cloud Chrome measurements at a 390 × 660 CSS pixel tray size. The browser sampled nine rotating poses per configuration after two warmup frames. The timer includes a synchronous one-pixel readback to wait for queued WebGL work. It excludes physics, tally, particle emission and time waiting for the next browser frame. Browser scheduling varied widely. These measurements cannot predict phone frame rates or battery use.

At full resolution, both test scenes produced identical output before and after grouping. The comparison read all 4,118,400 RGBA channels per scene. Both passes together still drew 7,426 triangles for Emerald and 7,490 for Starfield.

During a throw, three consecutive frame intervals above 36 ms trigger one temporary reduction on high-density screens. An interval of 1.5 seconds or longer resets the streak. The tray retains at least one render pixel per CSS pixel and restores the original resolution for the final draw. The result, controls and physics stay independent of render resolution.

The optional benchmark stays outside the deployed site. To repeat it, serve the repository root on loopback and open [the rendering profile](http://127.0.0.1:8000/scripts/render-profile.html). It now compares the grouped and layered materials in the same browser session.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

The follow-up build uses 249,138 gzip bytes for the required modules and 268,864 with optional effects. A browser test rolled 32 d20s and rerolled the last one after changing themes. Both totals matched the sum of visible results. The other 31 dice kept their values.

## Remaining performance risks in priority order

1. Test 32 dice with shadows and complex materials on a physical mobile GPU. No device frame-rate or battery measurements were collected. Check the adaptive resolution thresholds against real device frame times.
2. Check cold-start latency on high-latency mobile connections. The smaller payload uses more module requests. Compare a waterfall with the existing preloads before adding more preloads.
3. Profile the history dialog with 20 maximum-size rolls. It still formats up to 1,399,860 values when opened. Consider expanding one roll at a time if that workload is common.

## Reproduction

Run from the Site repository root with Node 24.

```sh
before=$(mktemp -d)
git archive 5f46154 dist/js dist/vendor | tar -xf - -C "$before"
node scripts/benchmark.mjs "$before"
node scripts/version-assets.mjs --check
node --test tests/*.mjs
```

The generated modules are checked in. To reproduce the one-time split from the exact original bundle, run the following in a clean checkout. The script verifies the input digest before writing. For a future library upgrade, regenerate from upstream modules and review the adapter names.

```sh
git show 5f46154:dist/vendor/dice-runtime.js | node scripts/split-runtime.mjs
node scripts/version-assets.mjs
node --test tests/*.mjs
```
