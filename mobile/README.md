# +1

The iOS and Android app **+1**, the successor of the Tally web app, built with React Native (Expo SDK 58) and TypeScript. The web app at the repository root is unchanged and still deployed on its own.

## Name

- `+1` is shown under the icon (`ios.infoPlist.CFBundleDisplayName`, and `plugins/withAndroidLabel.js` on Android) and in the app.
- `Plus1` is the internal name (`expo.name`), because native project names cannot keep a `+`. The identifier is `com.wip06.plus1`.
- Backups still say `tally` and storage keys keep their `tally-` prefix, so existing data stays readable.

## Run it

```sh
cd mobile
npm install
npm run ios        # iOS simulator, through Expo Go
npm run android    # Android emulator or device
npm run check      # type-check + tests
```

`npm start` shows a QR code to open the app on a phone with Expo Go.

## TestFlight

```sh
cd mobile
npx eas-cli@latest build --platform ios --profile production --auto-submit
```

The build is made and signed on Expo's servers (`eas.json`), then sent to App Store Connect. It needs a paid Apple Developer account, and asks for the Apple sign-in in the terminal. Build numbers are kept by Expo.

## Languages

French on a phone set to French, English everywhere else. The language is read at startup.

- All texts are in `src/i18n/`: `fr.ts` and `en.ts`. TypeScript rejects an entry missing from either.
- The shared code in `../src` writes French (default names, backup errors, theme descriptions). The app translates those on its side, without changing it.
- Dice marks are drawn with the small stroke font in `src/core/dice/glyphs.ts`: a new letter has to be added there.
- Names already saved (teams, counters) are user data and are never translated.

## Using the app

The names below are the French ones.

- **Home**: one row per counter or timer. Swipe a row left to delete it; **+** creates one, **Dés** opens the dice.
- **Game screen**: each team is a large colored area. Up to 4 teams share the screen; from 5 on they become a scrolling list.
  - Tap to add a point; swipe down to remove one (in list mode, use the **−1** button).
  - Swipe a team left to delete it (a confirmation is asked).
  - **Free** mode: tap a team to open a keypad (`12`, `+5`, `-3`, `×2`).
  - Tap a team's name to rename it, recolor it or remove it.
  - The shuffle button draws who starts (and gives them the serve in tennis).
- Areas never move during a game. The leading team gets an **EN TÊTE** badge instead of moving to the top, as it does on the web.
- **History** opens with a table of wins per team.
- **Backups** use the same text format as the web app, so data can be copied from one to the other.

## Mobile-only features

**Dice** (from the home screen or during a game)

- Seen from above, on a felt mat: d3, d4, d6, d8, d10, d%, d12, d20, coin, Fudge, poker, yes/no and color dice, up to 8 at once.
- Shake the phone: the dice keep rolling until you stop. Holding **Lancer** does the same; a tap rolls once.
- Tap a die to keep it out of the next roll; long-press it to remove it.
- The chevron at the bottom shows or hides the dice selection.

**Per counter** (counter settings)

- Points per tap (1, 2, 5 or 10) in tap mode.
- "Lowest score wins": the target becomes the limit that ends the game.
- Duplicate a counter with its settings and teams.

**Preferences** (app settings): vibrations, keep the screen on, shake to roll, face-to-face (with two teams, the top area is turned toward the other player), confetti, theme background art, on-screen help.

The web app keeps the per-counter options in backups but does not apply them: a "lowest wins" game restored there is ranked highest first.

## Shared code

Game rules, data model, persistence, themes and the backup format are **imported from `../src`**, not copied. A change there affects both apps, so run `npm run check` in both folders. The web deploy workflow does not check the mobile app.

Everything goes through [`src/core/shared.ts`](src/core/shared.ts), which first installs a SQLite-backed `localStorage` so the web storage code runs as is.

One thing is duplicated: the interface colors of each theme live in `../styles.css` for the web and in [`src/core/palettes.ts`](src/core/palettes.ts) for mobile. `__tests__/themes.test.tsx` fails if they drift apart.

```
src/
  app/     Screens (Expo Router): home, counter/[id], history, dice, settings
  i18n/    French and English texts
  core/    Bridge to ../src, plus mobile-only pure logic (layout, keypad, history text, game options, shake)
    dice/  Solids, faces, glyphs and the projection that turns a die into SVG paths
  state/   React store over the shared data, undo, countdown, preferences, dice on the mat
  ui/      Components
__tests__/ Logic and screen tests (Jest)
```

## How the dice are drawn

There is no 3D engine: each die is built from its vertices, rounded, rotated and projected into `react-native-svg` paths on the animation thread (Reanimated). Polygons are grouped by brightness, so a die uses a fixed number of paths. The outline of a rounded die is computed separately, as a curve. The body is drawn slightly larger than the die and clipped to that curve, so the edge stays crisp and round whatever the mesh. A coarser mesh is used while it moves and the fine one once it settles. The result is drawn first, then the animation ends on that face.

### Performance

`react-native-svg` redraws every changed path on the CPU, so the cost grows quickly with the number of dice. With more than one die on the table, a moving die gets a lighter rendering (`light` in `projectDie`): half the shades, no gloss, no engraving, no outline stroke on polygons and a plain round shadow. Everything comes back when it settles. Layers that the light rendering skips follow a constant empty frame, so Reanimated does not even recompute them.

Measured on the iOS simulator in development mode, right after starting the app, six-sided dice being shaken: about 60 frames per second with 1, 2 or 4 dice and 33 with 8. Going further would need a GPU renderer such as `@shopify/react-native-skia`.

Restart the app before judging speed: after many hot reloads it ran noticeably slower (adding and removing dice does not cause this).

## Notes

- `metro.config.js` and the `jest.modulePaths` entry let files in `../src` resolve dependencies from `mobile/node_modules`.
- `overrides.react-dom` in `package.json` keeps it at the same version as `react`; without it `npm install` fails.
- The version shown in the settings comes from `app.json`.
- In Expo Go, shaking a real phone may also open Expo's developer menu. That menu is not part of a store build.
- Simulators have no accelerometer: hold **Lancer** to see the dice keep rolling.
