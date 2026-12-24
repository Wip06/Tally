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

### Updates without a new build

Builds of the `production` profile listen to the `production` update channel (`expo-updates`). A change to JavaScript or images only (themes, texts, fixes) is sent to installed apps with:

```sh
cd mobile
npx eas-cli@latest update --channel production --message "What changed"
```

The app downloads the update when it starts, and uses it from the next start.

The runtime version is a fingerprint of the native side (`runtimeVersion: { policy: "fingerprint" }` in `app.json`). An update only reaches builds with the same fingerprint. Adding or upgrading a native library, or changing the icon, permissions or `app.json` native settings, changes the fingerprint: that needs a new build.

Test an update before sending it: it reaches every user of the channel at once.

## Free and premium

The app is free and has no ads. A one-time **"+1 Premium"** in-app purchase (one non-consumable product, no subscription) unlocks the fourteen premium themes. What stays free for good: the three scoring modes, unlimited counters and teams, timers, all dice, history, backups, the options, and four themes (Frappé, Carnet, Contraste, Ardoise). Never move something already free behind the purchase. Planned premium extras: ready-made game models, longer history with statistics, a shareable result card.

**The switch.** `PREMIUM_THEMES_HIDDEN` in `src/core/premiumSwitch.ts`:

- `true` (what is published today): only the four free themes exist, there is no purchase screen, and the app never contacts the store. A premium theme already saved on the device falls back to Frappé at startup, and one found in a restored backup is ignored.
- `false`: the premium themes are listed after the free ones, locked, with the "+1 Premium" screen and "Restore purchases" (in Settings and on that screen). Only set it to `false` once the product exists in the stores (below). Set it back to `true` for any build that must not sell yet.

**Code.**

- `src/purchases/`: `store.ts` (what the app asks the store, and the product id), `expoIap.ts` (the real store, with `expo-iap`: StoreKit 2 and Play Billing, no server and no third-party account), `mockStore.ts` (simulated), `index.ts` (picks one).
- `src/state/premium.ts`: "owned" is kept on the device so it works offline, and rechecked against the store at each launch. A refund closes premium (and a premium theme in use) at the next launch the store answers. A purchase waiting for approval (Ask to Buy) unlocks when the store confirms it. Buy and restore live here.
- `src/app/premium.tsx` (purchase screen, with a live preview of the theme touched) and `src/ui/ThemePreview.tsx`. The Settings screen shows the themes in two groups, free first.
- Tests: `premiumStore` (expo-iap with a fake module), `premiumState`, `premiumScreens` (switch forced to `false`), `premiumHidden` (switch on `true`).
- Not done on purpose: no server-side receipt check. The system verifies purchases, and a tampered app could unlock locally; fine for a small one-time purchase.

**Before turning it on.**

1. App Store Connect: the Paid Apps agreement, tax and banking info must be signed. Then In-App Purchases → create a **Non-Consumable** with product id `com.wip06.plus1.premium` (`PREMIUM_PRODUCT_ID`), a price, a name and description in French and English, and a screenshot of the purchase screen for review. The first in-app purchase is sent for review together with an app version.
2. Google Play Console: Monetize → In-app products → create the same product id, with a price, and activate it. Add license testers to try it.
3. Make a new native build (`expo-iap` is a native module). TestFlight purchases use the sandbox and cost nothing.
4. Try, on a real phone: buy, cancel, restore after deleting and reinstalling, airplane mode (stays unlocked), and a second device with the same Apple ID.

In development, Expo Go has no purchase module, so a simulated store answers (price 2,99 €, instant purchase). Preview the screens with `exp://<host>:8081/--/preview?theme=cosmos&screen=premium` (needs the switch on `false`).

### Premium theme scenes

A premium theme is more than colors. Seven are living materials (Soie, Aurore, Encre, Kintsugi, Opale, Abysses, Braise; see **Materials**). Each of the 7 others (Feutre, Terrain, Arcade, Provence, Lagon, Sakura, Cosmos) has two parts in `src/ui/scenes/<Theme>.tsx`, registered in `src/ui/scenes/index.ts` (`THEME_SCENES`). The free themes keep the simple backdrop of `src/ui/Backdrop.tsx`.

- `<Theme>Scene`: an animated scene behind every screen. Each layer is a static SVG, moved by `Motion` (`scenes/motion.tsx`) with opacity and transforms only, so the drawing is computed once. Scenes stand still when the screen is not in front, or when the phone asks for reduced motion.
- `<Theme>Skin`: a static relief and pattern over each team zone, drawn by `ZoneSkin` (`scenes/skins.tsx`), so the theme shows during a game. It is seeded per team, follows the "theme backdrop" preference, and must stay readable on light and dark team colors (`onLight`).
- Team colors of Cosmos, Lagon and Feutre are app-only (`src/core/teamColors.ts`), applied over the shared themes in `src/core/shared.ts`. The web site keeps its own.
- `react-native-svg` has no blur or filters: use gradients, clip paths and opacity.
- Keep the top of a scene and the bottom hint line quiet, so the interface text stays readable, and avoid the "+" button (bottom right) for important shapes.
- Preview in development, without creating counters by hand: open `exp://<host>:8081/--/preview?theme=cosmos&screen=game` (`screen`: `home`, `game`, `settings`, `dice`). It creates sample counters if there are none. Without a simulator tap tool, `xcrun simctl openurl booted <url>` then `xcrun simctl io booted screenshot file.png` gives screenshots. When Expo Go is already open, iOS first asks to confirm the link, which needs a tap.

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
  - **Rounds** mode (**Manches**): a score sheet with one line per round and the totals on top. **Manche 7** enters the scores of all teams in one panel; tap a line to correct or delete it, tap a total to edit the team. With many teams the columns keep a readable width and the table scrolls sideways.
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

**Game models** (`src/core/games.ts`): when creating a counter, pick a game (belote, tarot, pétanque, darts…) to get its mode, teams, target and "lowest wins" setting. Everything stays editable. Only public-domain games, no brand names.

**Custom models** (`src/state/customGames.ts`): "New template" in the same panel creates your own model (name, mode, players or teams, count, target, count down, lowest wins). They are stored under `tally-mobile-games-v1`, apart from the counters, and travel in the backup as an extra `games` field; restoring adds them without removing the ones on the device.

**Result image** (`src/core/result.ts`, `src/ui/ResultImage.tsx`): a 4:5 picture of the ranking, or of the winner with every round (up to 20), in the colours of the current theme. Shared from the end-of-game banner, the counter settings or the history. It uses `react-native-view-shot` and `expo-sharing`, which are native: it needs a new build, not an update.

**Materials** (`src/core/materials.ts`, `src/core/materialShaders.ts`, `src/ui/MaterialView.tsx`): seven animated Skia shaders (silk, aurora, ink, kintsugi, opal, deep sea, embers) that fill each player's zone in their colour and ripple under the finger. Each one is a premium theme with the same id. All but Braise exist only in the app: `src/core/shared.ts` adds them to the shared theme lists. Score fonts are system fonts, with a close equivalent on Android. While the premium themes are hidden, try a material at the top of the settings (development only).

**Usual players** (`src/core/players.ts`): the team panel suggests names already used in other counters and in the history, most used first. They are computed from existing data, nothing more is stored.

**Rounds** (`src/core/rounds.ts`) are an option of a "Free" counter (`sheet`, `rounds`), so the shared model is unchanged: the web app keeps them in backups and shows the totals. With **count down**, the target is the starting score and the first at exactly 0 wins (darts): a round that would go below 0 does not count and is struck through. The stored score stays the sum of points, only the display is reversed (`shownScore`). In count down, scores can be entered on a dartboard (`src/core/darts.ts`, `src/ui/Dartboard.tsx`): touch, slide to adjust, release to plant the dart, three per turn. Its double and triple rings are wider than real ones, to be touchable. A switch goes back to the keypad. Points scored in another mode become a round when switching to the sheet. Finished games keep their rounds in the history.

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

There is no 3D engine: each die is built from its vertices, rounded, rotated and projected into `react-native-svg` paths on the animation thread (Reanimated). Polygons are grouped by brightness, so a die uses a fixed number of paths. The outline of a rounded die is computed separately, as a curve. The body is drawn slightly larger than the die and clipped to that curve, so the edge stays crisp and round whatever the mesh. Inside that clip, the background and the gloss are fixed shapes that never need updating. Each polygon is pushed out by a fraction of a point so that neighbours overlap and no seam shows, which is cheaper than stroking them. A coarser mesh is used while it moves and the fine one once it settles. The result is drawn first, then the animation ends on that face.

### Performance

`react-native-svg` redraws every changed path on the CPU, so the cost grows quickly with the number of dice. Profiling showed that most of the time goes into converting the props of each updated path and into re-reading path strings, which its parser does one character and one number at a time; drawing itself is a small part. Hence:

- Paths are written as short as possible: coordinates in tenths of a point, the first vertex of a shape absolute and the next ones relative, no useless zeros, and pips as two elliptic arcs rather than 17-sided polygons. For a six-sided die this cut the numbers sent per frame by a quarter and the characters by 40 %.
- With more than two dice on the table (`BUSY_TABLE` in `src/app/dice.tsx`), a moving die gets a lighter rendering (`light` in `projectDie`): a coarser mesh, half the shades, no engraving and a plain round shadow. The gloss stays. Everything comes back when it settles. Layers that the light rendering skips follow a constant empty frame, so Reanimated does not even recompute them.

Measured on the iOS simulator in development mode, right after starting the app, six-sided dice being shaken: about 60 frames per second with 1 to 4 dice and 34 with 8. A finer mesh while moving drops 4 dice to about 37. Smooth shading without visible bands would need a GPU renderer such as `@shopify/react-native-skia`, which can colour triangles per vertex.

Restart the app before judging speed: after many hot reloads it ran noticeably slower (adding and removing dice does not cause this).

## Notes

- `metro.config.js` and the `jest.modulePaths` entry let files in `../src` resolve dependencies from `mobile/node_modules`.
- `overrides.react-dom` in `package.json` keeps it at the same version as `react`; without it `npm install` fails.
- The version shown in the settings comes from `app.json`.
- In Expo Go, shaking a real phone may also open Expo's developer menu. That menu is not part of a store build.
- Simulators have no accelerometer: hold **Lancer** to see the dice keep rolling.
