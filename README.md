# QuizNomad Score Lab & Travel Guide Kit (`quiznomad-score-kit`)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

An independent, zero-dependency, MIT-licensed **offline score calculator, rarity-tier A vs. B comparator, CSV/Markdown exporter, and player guide kit** built for **[QuizNomad](https://quiznomad.com/)** — the free 7-stop daily geography browser game (no login, no download, no countdown timer).

> **Scope note:** This repository contains an offline companion calculator, browser tool, and original player guides. It does **not** include the QuizNomad website source code, does not call QuizNomad APIs, and does not submit voluntary daily rankings on your behalf. Play the official game at [https://quiznomad.com/](https://quiznomad.com/).

## Live Links & Guides

- **Play QuizNomad (Free, Browser-Based):** [https://quiznomad.com/](https://quiznomad.com/)
- **Today’s 7-Stop Daily Journey:** [https://quiznomad.com/daily-geography-game](https://quiznomad.com/daily-geography-game)
- **3-Stop Interactive Tutorial:** [https://quiznomad.com/how-to-play](https://quiznomad.com/how-to-play)
- **Official Scoring & Rarity Rules:** [https://quiznomad.com/scoring](https://quiznomad.com/scoring)
- **Interactive Offline Comparator (GitHub Pages):** [https://cydiz.github.io/quiznomad-score-kit/](https://cydiz.github.io/quiznomad-score-kit/)

### Included Player Guides

1. [Getting Started with QuizNomad](guides/getting-started.md) — 7-stop flow, 00:00 UTC reset, local browser saves, and Passport stamp rules.
2. [Scoring v2 & Editorial Rarity Tiers](guides/scoring-and-rarity.md) — 680-point balanced scale, 6 editorial tiers (`10`–`100`), penalties, and Clean Sweep.
3. [City & Food Pairings Guide](guides/city-food-pairings.md) — Earning the `+30` local match bonus and Gold Passport stamps across 20 countries.
4. [Daily Journey vs. Practice Modes](guides/daily-vs-practice.md) — Flag Quiz, World Map Quiz, Capital Cities, Rare Answer Game, and Unlimited Practice.

## What the Offline Tool Does

- Recalculates any 7-stop **QuizNomad scoring v2** journey (`Route`, `Flag`, `City`, `Food`, `Culture`, `Landmark`, `Hidden`) on the balanced **680-point** scale.
- Validates rarity tiers (`common=10`, `uncommon=25`, `rare=45`, `hidden=65`, `legendary=85`, `secret=100`, `fixed=100`, `missed=0`), mistake penalties (`-10` per distinct miss, floored at `0`), optional final-stop hint (`-10`), and `+30` City–Food local match rules.
- Computes **Clean Sweep**, **Passport stamp eligibility** (none / standard / gold), **Traveler Rank**, and the 5-tier spoiler-free emoji grid (`💎🟩🟨🟧⬜`).
- Compares **Run A vs. Run B** with explicit **`A − B`** signed deltas, including tie detection when two runs reach the same total via different stops or bonuses.
- Exports RFC-4180 **CSV** comparison sheets and spoiler-free **Markdown** recaps from both the CLI and the standalone offline HTML tool.

## Quick Start (Node.js ≥ 18)

> **npm status:** Publication to the public npm registry is pending CLI login (`npm publish` has not been run yet). Install or run directly from this GitHub repository or release tarball.

```bash
git clone https://github.com/cydiz/quiznomad-score-kit.git
cd quiznomad-score-kit
npm test
```

### CLI Examples

```bash
# Score a single 7-stop run as JSON
node bin/quiznomad-score-kit.js score --file examples/run-a.json

# Export a spoiler-free Markdown recap
node bin/quiznomad-score-kit.js score --file examples/run-a.json --md

# Compare Run A minus Run B and export CSV
node bin/quiznomad-score-kit.js compare --a examples/run-a.json --b examples/run-b.json --csv
```

### JavaScript ESM Example

```js
import { scoreJourney, compareJourneys, exportComparisonCsv } from './index.js'

const runA = {
  label: 'Bari + Orecchiette',
  cityFoodMatch: true,
  stops: [
    { stop: 'Route', tier: 'fixed', wrongs: 0 },
    { stop: 'Flag', tier: 'fixed', wrongs: 0 },
    { stop: 'City', tier: 'legendary', wrongs: 0 },
    { stop: 'Food', tier: 'hidden', wrongs: 2 },
    { stop: 'Culture', tier: 'fixed', wrongs: 0 },
    { stop: 'Landmark', tier: 'fixed', wrongs: 0 },
    { stop: 'Hidden', tier: 'hidden', wrongs: 0 },
  ],
}

console.log(scoreJourney(runA))
// => total: 625, pct: 92, stamp: 'gold', cleanSweep: false
```

## Standalone Browser App & Integrations

- `integrations/static-space/` — Self-contained HTML/CSS/JS offline score lab (zero network calls, mobile responsive at 390px, real CSV & Markdown file downloads).
- `integrations/chrome-extension/` — Zero-permission Manifest V3 offline popup archive (local build only).
- `integrations/docker/Dockerfile` — Minimal `node:22-alpine` non-root CLI container definition.

## Free Terms & Limitations

- QuizNomad itself is completely free to play in a browser with no account required ([About QuizNomad](https://quiznomad.com/about)).
- Editorial rarity levels are curated estimates, not live player percentages ([Data Sources](https://quiznomad.com/sources)).
- This kit runs 100% offline; it cannot fetch your private browser passport or query the live `/api/daily-rank` tally.

## License

MIT — covers only the original offline calculator, browser tool, and documentation in this repository.
