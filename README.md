# ShuttleQuest — 9-Week Fitness RPG (PWA)

A mobile-first, offline-capable Progressive Web App that turns a fixed 63-day (9-week) fat-loss & muscle-retention plan into a forgiving dark-arcade RPG.

## Quick Start

```bash
npm install
npm run dev
```

Run unit tests:

```bash
npm test
```

Build production PWA bundle:

```bash
npm run build
npm run preview
```

## Importing Your Plan & Past History

1. **Sample Plan Included**: On first launch, ShuttleQuest automatically loads `public/sample-plan.csv` (your 63-day plan from Mon 14 Dec 2026 to Sun 14 Feb 2027).
2. **Import Custom CSV / Excel**:
   - Open **Settings → Import Plan (.csv / .xlsx)**.
   - Expected columns: `Day, Session, Done, Steps, Food, What to do, Weight (kg), Waist (cm), Notes, Week, Phase`.
   - Multi-line `What to do` cells are parsed into:
     - **Effort cue** (leading non-numbered lines)
     - **Numbered exercises** (e.g. `1. Hack squat or leg press 2×6–10`)
     - **Daily targets** (e.g. `Steps 8–10k | 2,300 kcal | 170 g protein | 3 L water`)
3. **Import Google Forms / Sheets Responses**:
   - Open **Settings → Import Forms Responses (.csv)**.
   - Matches each row by `Date` or `Timestamp` (`YYYY-MM-DD` or standard date string) and marks matching quests (`Workout`, `Steps`, `Food`, `Weigh-in`, `Measure`, `Check-in`) and `Weight (kg)` / `Waist (cm)` as completed.
4. **Backup & Restore**:
   - All state is stored locally in IndexedDB (`localForage`). Use **Settings → Export JSON Backup** and **Restore JSON** to back up or transfer between devices.

## Deploying

### Vercel
- Connect the repository to Vercel (framework preset: **Vite**, build command: `npm run build`, output directory: `dist`). `vercel.json` is included for SPA rewrites.

### GitHub Pages
- `vite.config.ts` uses `base: './'`, so the `dist/` folder works on any subpath (`https://<user>.github.io/<repo>/`).
- Build with `npm run build` and publish `dist/` to your `gh-pages` branch (or via GitHub Actions).

### Android APK (Capacitor + GitHub Actions)
- Pushing to `main` or `master` automatically triggers [build-apk.yml](file:///d:/FITNESS%20APP/.github/workflows/build-apk.yml), which builds `ShuttleQuest-debug-apk` (`app-debug.apk`) in GitHub Actions and attaches it as a downloadable workflow artifact.
- To build locally instead, install JDK 17 + Android Studio, then run `npm run build && npx cap sync android && npx cap open android`.

## Economy Tuning

All coin rewards, streak multipliers, boss bonuses, shop prices, cooldowns, and badminton ranks live in [`src/config/economy.ts`](src/config/economy.ts).

## Assumptions Made

1. **Sequential 63-Day Anchoring**: Because the `Day` column in the spreadsheet uses `"Mon 14 Dec"` without a year, rows without a 4-digit year are anchored sequentially from the configured Start Date (`2026-12-14` by default, re-anchorable in Settings).
2. **Cardio & Retest Days**: Days without numbered exercises whose `Session` is `Cardio` or `Retest` generate a single tappable workout quest so those sessions still count toward daily completion and Session Clear bonuses.
3. **Calorie Safety Floor**: `ECONOMY_CONFIG.minKcalFloor` is locked at `2300` kcal. Even if an imported CSV specifies a lower calorie target, the parser clamps it up to `2300` kcal (higher targets like `2,800 kcal (extra carbs)` in Week 9 are preserved).
4. **Measure & Check-in Detection**: Measure-day quests (`waist, hips, photos`) are automatically added whenever `Notes`, `Session`, or `What to do` mentions `measure`, `waist, hips`, or `body scan`. Weekly Boss check-in quests are added on Sundays or when `weekly check` is present.
5. **Chest Cosmetic Odds**: Opening a Perfect Day chest has a 35% chance to unlock a random unowned cosmetic (falling back to `5–25` bonus coins once all cosmetics are owned).
6. **Streak Evaluation**: A day counts toward the streak when all active quests are completed (or in **Bad Day Mode**, the first 2 lifts + Food quest). Missed days consume 1 Streak Shield if available (1 free shield granted automatically every 7 days); otherwise the streak resets to 0 while **coins, XP, and levels are never lost**.
7. **PWA Icons & Fonts**: Custom vector/PNG icons (`192×192`, `512×512`, and `SVG`) are bundled in `public/icons/`. Google Fonts (`Chakra Petch` & `Inter`) are runtime-cached by Workbox with system font fallbacks for full offline support.
