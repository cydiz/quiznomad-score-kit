export const STOPS = Object.freeze([
  'Route',
  'Flag',
  'City',
  'Food',
  'Culture',
  'Landmark',
  'Hidden',
])

export const RARITY_TIERS = Object.freeze({
  missed: 0,
  common: 10,
  uncommon: 25,
  rare: 45,
  hidden: 65,
  legendary: 85,
  secret: 100,
  fixed: 100,
})

export const VALID_BASE_POINTS = Object.freeze([0, 10, 25, 45, 65, 85, 100])
export const MAX_DAILY_SCORE = 680
export const LOCAL_MATCH_BONUS = 30
export const WRONG_PENALTY = 10
export const HINT_PENALTY = 10
export const STAMP_MIN_CORRECT = 3

/**
 * Normalize a rarity tier label or base point number into numeric base points.
 * Throws RangeError for unrecognized tiers or point values.
 */
export function resolveBasePoints(tierOrPoints) {
  if (typeof tierOrPoints === 'number') {
    if (!Number.isInteger(tierOrPoints) || !VALID_BASE_POINTS.includes(tierOrPoints)) {
      throw new RangeError(
        `Invalid base points "${tierOrPoints}". Allowed values: ${VALID_BASE_POINTS.join(', ')}.`,
      )
    }
    return tierOrPoints
  }
  if (typeof tierOrPoints === 'string') {
    const key = tierOrPoints.trim().toLowerCase()
    if (Object.prototype.hasOwnProperty.call(RARITY_TIERS, key)) {
      return RARITY_TIERS[key]
    }
  }
  throw new RangeError(
    `Invalid rarity tier "${String(tierOrPoints)}". Allowed tiers: ${Object.keys(RARITY_TIERS).join(', ')}.`,
  )
}

function classifyCell(stopInput, base) {
  if (base === 0) return { kind: 'missed', glyph: '⬜' }
  if (stopInput.wrongs > 0 || stopInput.assisted) return { kind: 'recovered', glyph: '🟧' }
  if (stopInput.editorial) {
    return base >= 65 ? { kind: 'gem', glyph: '💎' } : { kind: 'safe', glyph: '🟨' }
  }
  return { kind: 'clean', glyph: '🟩' }
}

/**
 * Rank title aligned with QuizNomad scoring v2 percentage thresholds.
 */
export function travelerRank(total, max = MAX_DAILY_SCORE) {
  const pct = max > 0 ? Math.round((total / max) * 100) : 0
  const title =
    total === 0
      ? 'Grounded at Gate 0'
      : pct >= 92
        ? 'Secret Diplomatic Courier'
        : pct >= 80
          ? 'Hidden Gem Hunter'
          : pct >= 65
            ? 'Seasoned Nomad'
            : pct >= 45
              ? 'Curious Traveler'
              : pct >= 20
                ? 'Wrong-Terminal Wanderer'
                : 'Atlas Menace'
  return { pct, title }
}

/**
 * Score a 7-stop QuizNomad Daily Journey (scoring v2, 680-point balanced scale).
 * @param {object} run
 */
export function scoreJourney(run) {
  if (!run || typeof run !== 'object') {
    throw new TypeError('Run input must be an object.')
  }
  if (!Array.isArray(run.stops) || run.stops.length !== STOPS.length) {
    throw new RangeError(
      `Run must include exactly ${STOPS.length} stops (${STOPS.join(', ')}).`,
    )
  }

  const max = run.max === undefined ? MAX_DAILY_SCORE : Number(run.max)
  if (!Number.isInteger(max) || max <= 0 || max > 730) {
    throw new RangeError(`Invalid max score "${run.max}". Expected an integer between 1 and 730.`)
  }

  const evaluatedStops = run.stops.map((entry, idx) => {
    if (!entry || typeof entry !== 'object') {
      throw new TypeError(`Stop #${idx + 1} (${STOPS[idx]}) must be an object.`)
    }
    const label = entry.stop || STOPS[idx]
    if (label !== STOPS[idx]) {
      throw new RangeError(
        `Stop #${idx + 1} must be "${STOPS[idx]}", received "${label}".`,
      )
    }

    const base =
      entry.tier !== undefined ? resolveBasePoints(entry.tier) : resolveBasePoints(entry.base)
    const wrongs = entry.wrongs === undefined ? 0 : Number(entry.wrongs)
    if (!Number.isInteger(wrongs) || wrongs < 0 || wrongs > 3) {
      throw new RangeError(
        `Stop "${label}" wrongs must be an integer between 0 and 3, received "${entry.wrongs}".`,
      )
    }
    const assisted = Boolean(entry.assisted)
    if (assisted && idx !== STOPS.length - 1) {
      throw new RangeError(
        `First-letter hint penalty is only available on the final stop ("Hidden"), not "${label}".`,
      )
    }
    const editorial =
      entry.editorial !== undefined ? Boolean(entry.editorial) : idx === 2 || idx === 3 || idx === 6
    const penalty = WRONG_PENALTY * wrongs + (assisted ? HINT_PENALTY : 0)
    const net = base === 0 ? 0 : Math.max(0, base - penalty)
    const cell = classifyCell({ wrongs, assisted, editorial }, base)

    return {
      stop: label,
      base,
      wrongs,
      assisted,
      editorial,
      penalty: base === 0 ? 0 : Math.min(base, penalty),
      net,
      cell: cell.kind,
      glyph: cell.glyph,
    }
  })

  const cityStop = evaluatedStops[2]
  const foodStop = evaluatedStops[3]
  const wantsMatch = Boolean(run.cityFoodMatch)
  if (wantsMatch && (cityStop.base === 0 || foodStop.base === 0)) {
    throw new RangeError(
      'cityFoodMatch cannot be true when either the City or Food stop was missed/skipped.',
    )
  }

  const localMatchBonus = wantsMatch ? LOCAL_MATCH_BONUS : 0
  const stopSum = evaluatedStops.reduce((sum, s) => sum + s.net, 0)
  const total = stopSum + localMatchBonus
  const correctStops = evaluatedStops.filter((s) => s.base > 0).length
  const totalWrongs = evaluatedStops.reduce((sum, s) => sum + s.wrongs, 0)
  const usedHint = evaluatedStops[6].assisted
  const cleanSweep =
    evaluatedStops.every((s) => s.base > 0 && s.wrongs === 0 && !s.assisted)
  const earnsStamp = correctStops >= STAMP_MIN_CORRECT && total > 0
  const stamp = !earnsStamp ? 'none' : localMatchBonus > 0 ? 'gold' : 'standard'
  const { pct, title } = travelerRank(total, max)
  const spoilerFreeGrid = evaluatedStops.map((s) => s.glyph).join('')

  return {
    version: 'scoring-v2',
    label: run.label ? String(run.label) : 'Daily Run',
    stops: evaluatedStops,
    correctStops,
    totalWrongs,
    usedHint,
    localMatchBonus,
    total,
    max,
    pct,
    cleanSweep,
    stamp,
    rankTitle: title,
    spoilerFreeGrid,
  }
}

/**
 * Compare two runs using signed difference (Run A minus Run B).
 * Positive delta means Run A scored higher; negative means Run B scored higher; 0 means tie.
 */
export function compareJourneys(runA, runB) {
  const a = scoreJourney(runA)
  const b = scoreJourney(runB)
  const deltaTotal = a.total - b.total
  const winner = deltaTotal > 0 ? 'A' : deltaTotal < 0 ? 'B' : 'TIE'
  const stopDeltas = STOPS.map((stop, idx) => ({
    stop,
    netA: a.stops[idx].net,
    netB: b.stops[idx].net,
    delta: a.stops[idx].net - b.stops[idx].net,
  }))
  const perStopDiffCount = stopDeltas.filter((d) => d.delta !== 0).length

  return {
    order: 'A - B',
    winner,
    isTie: deltaTotal === 0,
    sameTotalDifferentPath: deltaTotal === 0 && (perStopDiffCount > 0 || a.localMatchBonus !== b.localMatchBonus),
    deltaTotal,
    deltaBonus: a.localMatchBonus - b.localMatchBonus,
    deltaPctPoints: a.pct - b.pct,
    runA: a,
    runB: b,
    stopDeltas,
  }
}

function csvEscape(value) {
  const str = String(value)
  if (/[",\r\n]/.test(str)) {
    return '"' + str.replace(/"/g, '""') + '"'
  }
  return str
}

/**
 * Export an A vs B comparison to RFC-4180 CSV with explicit A - B delta column.
 */
export function exportComparisonCsv(runA, runB) {
  const cmp = compareJourneys(runA, runB)
  const rows = [
    ['Row', 'Run A Net', 'Run B Net', 'Delta (A - B)', 'Run A Base', 'Run B Base', 'Run A Wrongs', 'Run B Wrongs'],
    ...cmp.stopDeltas.map((d, idx) => [
      d.stop,
      d.netA,
      d.netB,
      d.delta,
      cmp.runA.stops[idx].base,
      cmp.runB.stops[idx].base,
      cmp.runA.stops[idx].wrongs,
      cmp.runB.stops[idx].wrongs,
    ]),
    [
      'Local Match Bonus',
      cmp.runA.localMatchBonus,
      cmp.runB.localMatchBonus,
      cmp.deltaBonus,
      '',
      '',
      '',
      '',
    ],
    [
      'TOTAL',
      cmp.runA.total,
      cmp.runB.total,
      cmp.deltaTotal,
      cmp.runA.max,
      cmp.runB.max,
      cmp.runA.totalWrongs,
      cmp.runB.totalWrongs,
    ],
  ]
  return rows.map((cols) => cols.map(csvEscape).join(',')).join('\n') + '\n'
}

/**
 * Export a single scored run as spoiler-free Markdown.
 */
export function exportRunMarkdown(run) {
  const s = scoreJourney(run)
  const lines = [
    `# QuizNomad Run Recap — ${s.label}`,
    '',
    `- **Score**: ${s.total} / ${s.max} (${s.pct}%)`,
    `- **Rank**: ${s.rankTitle}`,
    `- **Grid**: ${s.spoilerFreeGrid}`,
    `- **Local Match Bonus**: +${s.localMatchBonus}`,
    `- **Clean Sweep**: ${s.cleanSweep ? 'Yes' : 'No'}`,
    `- **Passport Stamp**: ${s.stamp}`,
    '',
    '| Stop | Base | Wrongs | Hint | Net | Tile |',
    '| --- | ---: | ---: | :---: | ---: | :---: |',
    ...s.stops.map(
      (st) =>
        `| ${st.stop} | ${st.base} | ${st.wrongs} | ${st.assisted ? 'Yes (-10)' : 'No'} | ${st.net} | ${st.glyph} |`,
    ),
    '',
    'Play today’s 7-stop route free at https://quiznomad.com/daily-geography-game',
  ]
  return lines.join('\n') + '\n'
}
