# How QuizNomad’s 680-Point Daily Geography Scoring Works (and a Zero-Dependency Offline Comparator)

*Canonical source:* `https://quiznomad.com/scoring`

Most daily geography games treat every correct answer equally: right or wrong, one point or zero. In [QuizNomad](https://quiznomad.com/), a free browser-based 7-stop daily geography game with no account or countdown timer, all three opening countries on a balanced daily route can reach **680 points**—yet two players who both solve all seven stops can end up with very different scores.

Here is how `scoring v2` works under the hood, why ties can happen across completely different paths, and how we built a tiny MIT-licensed offline comparator (`quiznomad-score-kit`) to verify runs and export CSV/Markdown recaps.

## 1. The Seven-Stop Structure (680-Point Scale)

Every [Daily Journey](https://quiznomad.com/daily-geography-game) resets at **00:00 UTC** and walks through seven linked stops:

1. **Route** (Fixed 100) — Pick one of three valid destination countries.
2. **Flag** (Fixed 100) — Match the country’s flag in up to 2 attempts.
3. **City** (Editorial rarity tiers) — Lock a valid city inside that country.
4. **Food** (Editorial rarity tiers) — Lock a regional specialty; match your chosen city for **+30 Local Match**.
5. **Culture** (Fixed 100) — Answer a local tradition or cultural stop.
6. **Landmark** (Fixed 100) — Identify a regional landmark.
7. **Hidden** (Editorial rarity, open typed) — Type a less obvious valid answer; an optional first-letter and letter-count hint costs up to `-10` once without using an attempt.

Five stops cap at 100 each (`500`), the best City + Food base combination adds `150`, and a matching City + Food pair adds `+30` for an exact **680** ceiling across every opening branch.

## 2. Editorial Rarity Tiers & Penalty Math

Editorial rarity tiers are curated estimates of familiarity—not live player percentages:

- **Common**: `10`
- **Uncommon**: `25`
- **Rare**: `45`
- **Hidden**: `65`
- **Legendary**: `85`
- **Secret**: `100`

Each distinct wrong confirmation subtracts `10` points from that stop, floored at `0`. Four-choice stops allow 2 attempts; six-choice and open-typed stops allow 3 attempts. Even if wrong tries reduce a locked City to `0`, it can still trigger the `+30` Local Match bonus when paired with its regional dish (for instance, **Bari + Orecchiette** or **Genoa + Basil pesto** in the [3-stop tutorial](https://quiznomad.com/how-to-play)).

## 3. Why Two Runs Can Tie at 595 via Different Paths

Consider comparing two runs using signed difference `Run A − Run B`:

- **Run A (595, no local match):** `100 + 100 + 85 (Legendary City) + 45 (Rare Food) + 100 + 100 + 65 = 595`.
- **Run B (595, with +30 local match):** `100 + 100 + 55 (Hidden City with 1 miss) + 45 (Rare Food) + 100 + 100 + 65 + 30 = 595`.

Both finish at `595 / 680 (88%)`, yet Run B earns a **Gold Passport stamp** via the local pairing while Run A keeps zero misses.

## 4. Try the Offline Comparator & Practice Modes

We packaged the exact `scoring v2` rules as a zero-dependency MIT-licensed CLI and offline HTML tool:

- **GitHub Repository:** [github.com/cydiz/quiznomad-score-kit](https://github.com/cydiz/quiznomad-score-kit)
- **Live Offline Score Lab (GitHub Pages):** [cydiz.github.io/quiznomad-score-kit](https://cydiz.github.io/quiznomad-score-kit/)
- **Play Today’s Route Free:** [quiznomad.com/daily-geography-game](https://quiznomad.com/daily-geography-game)
- **Practice Modes:** [Flag Quiz](https://quiznomad.com/flag-quiz) · [World Map Quiz](https://quiznomad.com/world-map-quiz) · [World Food Quiz](https://quiznomad.com/food-quiz) · [Unlimited Practice](https://quiznomad.com/unlimited)

*(Transparency note: This companion walkthrough and offline tool were drafted and packaged with AI assistance based on QuizNomad’s public scoring rules at `https://quiznomad.com/scoring`.)*
