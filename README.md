# Adventurer’s Dice

[Open the dice roller](https://dice.dndadventurerslog.com/) or [try six d6](https://dice.dndadventurerslog.com/?d6=6).

Select a mix of dice from d4 through d100. Roll the tray, shake a supported phone after enabling motion, or click or flick a single die to reroll it. Each visit starts with a random dice theme and matching tray. Use **Themes** to the left of **Roll** to change the dice or choose a different tray.

## Run locally

Serve the static files from the repository root with Python 3.

```sh
python3 -m http.server 8000 --directory dist --bind 127.0.0.1
```

Open [localhost](http://127.0.0.1:8000/). No build step is required. Use HTTPS on a phone for motion access.

The public source includes the playback code. The licensed sound recordings are excluded, so local rolls are silent. The optional audio file goes at `dist/assets/tray.mp3`. Its clip offsets and lengths in seconds are defined in `dist/js/cues.js`.

After editing styles or scripts, run `node scripts/version-assets.mjs` to update the stylesheet filename and module URLs. Commit the resulting changes with your edits.

## Test

Use Node.js 24 to run the tests.

```sh
node scripts/version-assets.mjs --check
node --test tests/*.mjs
```

## Presets

Use one integer from 0 through 99 per die type, such as `?d4=1&d6=2&d20=1`. Omitted dice default to zero when a supported parameter is present.

Third-party runtime licenses are in [dist/vendor](dist/vendor).
