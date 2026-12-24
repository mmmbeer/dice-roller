# Adventurer’s Dice

[Open the dice roller](https://dice.dndadventurerslog.com/) or [try six d6](https://dice.dndadventurerslog.com/?d6=6).

Select a mix of dice from d4 through d100. Roll the tray, shake a supported phone after enabling motion, or click or flick a single die to reroll it. Each visit starts with a random dice theme and matching tray. Use **Themes** to the left of **Roll** to change the dice or choose a different tray.

## Review rolls

Select the total or the history button to view the last 20 rolls in this session. Expand rolls to compare individual dice and subtotals. Filter for rerolls, natural 20s or natural 1s. Held dice contribute to the total without counting as new critical rolls. Choose **Load dice** to restore the counts for a new roll.

## Install and play offline

Open the [dice roller](https://dice.dndadventurerslog.com/) while online. Select **Install**, follow the browser instructions and wait for **Ready offline**. On supported phones, use the fullscreen control to expand the tray. Animated finishes respect the device’s reduced motion setting.

## Run locally

Serve the static files from the repository root with Python 3.

```sh
python3 -m http.server 8000 --directory dist --bind 127.0.0.1
```

Open [localhost](http://127.0.0.1:8000/). This serves the editable source. Use HTTPS on a phone for motion access.

The public source includes the playback code. The licensed sound recordings are excluded, so local rolls are silent. The optional audio file goes at `dist/assets/tray.mp3`. Its clip offsets and lengths in seconds are defined in `dist/js/cues.js`.

After editing styles or scripts, run `node scripts/version-assets.mjs` to update the stylesheet filename and module URLs. Commit the resulting changes with your edits.

## Build the offline app

Use Node.js 24 and npm. Run these commands from the repository root.

```sh
npm ci
npm run build
python3 -m http.server 8000 --directory build --bind 127.0.0.1
```

Serve the generated `build/` directory over HTTPS or use [localhost](http://127.0.0.1:8000/) for testing. The build includes versioned bundles and a service worker. Add any licensed audio before building so the offline cache includes it. Close all open app windows after an update finishes downloading to activate the new version.

## Test

Use Node.js 24 to run the tests.

```sh
node scripts/version-assets.mjs --check
node --test tests/*.mjs
```

## Presets

Use one integer from 0 through 99 per die type, such as `?d4=1&d6=2&d20=1`. Omitted dice default to zero when a supported parameter is present.

Third-party runtime licenses are in [dist/vendor](dist/vendor).
