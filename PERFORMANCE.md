# Adventurer’s Dice performance review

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

The optional benchmark stays outside the deployed site. To repeat it, serve the repository root on loopback and open [the rendering profile](http://127.0.0.1:8000/scripts/render-profile.html). It compares the factory geometry and the grouped geometry in the same browser session.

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
