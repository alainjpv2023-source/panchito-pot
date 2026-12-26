# Panchito’s Pot / La Olla de Panchito

A Caribbean merge-drop game for touch, mouse and keyboard. No runtime packages, trackers, remote fonts, payments or ad SDK. The intended web address after deployment is [mydayfit.pages.dev/panchito-pot/](https://mydayfit.pages.dev/panchito-pot/).

## Play

Drag to aim and release, click, tap, or use the arrow keys and Space. P or Escape pauses. Drop identical ingredients together to make the next one. Keep the stack below the dashed line. Two continuous seconds over the line spill the pot. Incoming pieces have a short landing allowance. Endless mode keeps going past level goals, all the way to giant sancocho. The two top-tier bowls cannot merge further.

The map has six zones of ten levels. Goals rotate among merges, score, a target ingredient and surviving a number of drops. Each tenth level has a narrower pot, heavier gravity or both. Win to unlock the next stop. Earn one star for winning, another without a rescue, and another with a combo or at most six drops. Only the highest rating sticks. Replay a level to improve it.

- Every third merge in a run gives one coin. A level pays 15–25 coins plus three per star. Bosses pay 60 plus stars. Combos within 110 simulation ticks multiply score up to 8×.
- At local midnight three daily missions rotate. Claim at least one each day for a streak. Each claim pays 20 coins plus the streak capped at 10 extra, and a Stir.
- Spend earned coins on Stir, Ladle, Upgrade, Pepper Blast, a second chance, or cosmetics. Stir tosses the pot. Ladle selects one piece. Upgrade boosts the ready drop. Blast removes tiers 1–3. One rescue clears the top 45% by count. Finish the first stop and boss of each zone for album cards. Drop or merge an ingredient to discover it.
- Choose English or Spanish on the title screen. Progress, inventory, unlocks, sound, language, daily state and best score stay in local storage. The running board is temporary. Clearing site/app data resets the save. If storage is blocked the game runs for the current session.

## Run and test

Use Node 22+ and Python 3. No install is required for normal development.

    npm start
    npm test
    npm run build

Open http://localhost:8080/ locally. Serve game/ directly or use dist/panchito-pot/ after building. The build also stages the same files in adapters/android/app/src/main/assets/. Run the build before invoking Gradle. The manual Pot tests workflow runs unit tests and a 390×844 Chromium smoke test. For optional local browser checks and regenerating icons and the feature graphic, install a separate development tool outside the checkout.

    tools_dir=$(mktemp -d)
    npm install --prefix "$tools_dir" playwright@1.56.1
    export NODE_PATH="$tools_dir/node_modules"
    export CHROME="$(command -v chromium)"
    npm run art
    npm run build
    npm run smoke

Use the path to Chrome in CHROME if Chromium is unavailable. POT_ROOT can point smoke checks at a deployed folder on disk. Late boss/overflow states use browser-only fixtures. The first level is played by real taps and the Node suite plays all 60 via simulated drops.

## Hosting and architecture

- game/rules.js contains a fixed 120 Hz circle simulation, mass-weighted contact resolution, level and economy rules, mission dates and save codec. game/game.js connects the UI, audio, optional vibration, input and rewards. game/art.js draws the characters and cookware. game/words.js contains parallel dictionaries.
- game/sw.js precaches this directory only. Bump its cache suffix on each release and keep the file list in sync. Serve over HTTPS or localhost. After the first successful load, install via the browser menu. Close old tabs before testing an updated worker.
- Copy the complete contents of dist/panchito-pot/ into MyDayFit public/panchito-pot/. No app routing changes are needed. With the Pages directory index the slashless URL resolves to the folder. The checkout had no Slide/Shaker hub to update. The privacy and support pages are standalone and also available in store/.
- The Android package is com.panchito.pot, following Slide’s com.panchito.slide. Version 1.0.0 (code 1), compile/target API 36, minimum 24. The adapter retains Slide’s fullscreen WebView, cutout and back handling. It loads bundled assets with network loads blocked. Use a current Android System WebView. See [signing](docs/KEYSTORE.md) for the manual AAB workflow.
- ADS_MODE='test' in game/rules.js gates a five-second local simulation in game/game.js. A completed countdown grants 25 coins, an Upgrade, or an overflow rescue. Cancellation pays nothing. Three completed simulations per local day across all placements. There are no active ad units. A future AdMob release would need a native rewarded callback, consent and privacy review, SDK and permission changes, updated store disclosures and separate testing. A flag alone cannot enable real ads.

See [Play materials](store/README.md) and [reel for review](docs/REEL.md). Both GitHub workflows are manual only. Neither publishes to Play or social media.
