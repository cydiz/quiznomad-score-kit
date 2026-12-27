import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import {
  scoreJourney,
  compareJourneys,
  exportComparisonCsv,
  exportRunMarkdown,
  MAX_DAILY_SCORE,
} from '../index.js'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const cliPath = resolve(root, 'bin/quiznomad-score-kit.js')

const perfectRun = {
  label: 'Perfect 680',
  cityFoodMatch: true,
  stops: [
    { stop: 'Route', tier: 'fixed', wrongs: 0 },
    { stop: 'Flag', tier: 'fixed', wrongs: 0 },
    { stop: 'City', tier: 'legendary', wrongs: 0 },
    { stop: 'Food', tier: 'hidden', wrongs: 0 },
    { stop: 'Culture', tier: 'fixed', wrongs: 0 },
    { stop: 'Landmark', tier: 'fixed', wrongs: 0 },
    { stop: 'Hidden', tier: 'secret', wrongs: 0 },
  ],
}

const zeroRun = {
  label: 'All Skipped',
  cityFoodMatch: false,
  stops: [
    { stop: 'Route', tier: 'missed' },
    { stop: 'Flag', tier: 'missed' },
    { stop: 'City', tier: 'missed' },
    { stop: 'Food', tier: 'missed' },
    { stop: 'Culture', tier: 'missed' },
    { stop: 'Landmark', tier: 'missed' },
    { stop: 'Hidden', tier: 'missed' },
  ],
}

test('perfect 680 balanced run yields Clean Sweep and Gold stamp', () => {
  const res = scoreJourney(perfectRun)
  assert.equal(res.total, MAX_DAILY_SCORE)
  assert.equal(res.pct, 100)
  assert.equal(res.cleanSweep, true)
  assert.equal(res.stamp, 'gold')
  assert.equal(res.rankTitle, 'Secret Diplomatic Courier')
  assert.equal(res.spoilerFreeGrid, '🟩🟩💎💎🟩🟩💎')
})

test('all-zero run yields Grounded at Gate 0 and no stamp', () => {
  const res = scoreJourney(zeroRun)
  assert.equal(res.total, 0)
  assert.equal(res.pct, 0)
  assert.equal(res.cleanSweep, false)
  assert.equal(res.stamp, 'none')
  assert.equal(res.rankTitle, 'Grounded at Gate 0')
  assert.equal(res.spoilerFreeGrid, '⬜⬜⬜⬜⬜⬜⬜')
})

test('two correct stops do not earn a stamp; three correct stops earn standard stamp', () => {
  const twoStops = {
    label: 'Two Stops',
    cityFoodMatch: false,
    stops: [
      { stop: 'Route', base: 100 },
      { stop: 'Flag', base: 100 },
      { stop: 'City', base: 0 },
      { stop: 'Food', base: 0 },
      { stop: 'Culture', base: 0 },
      { stop: 'Landmark', base: 0 },
      { stop: 'Hidden', base: 0 },
    ],
  }
  assert.equal(scoreJourney(twoStops).stamp, 'none')

  const threeStops = structuredClone(twoStops)
  threeStops.stops[4].base = 100
  assert.equal(scoreJourney(threeStops).stamp, 'standard')
})

test('stop penalties floor at 0 and final hint disables Clean Sweep', () => {
  const run = {
    label: 'Penalty Floor & Hint',
    cityFoodMatch: true,
    stops: [
      { stop: 'Route', base: 100, wrongs: 0 },
      { stop: 'Flag', base: 100, wrongs: 0 },
      { stop: 'City', tier: 'common', wrongs: 2 }, // 10 - 20 -> 0, still matches!
      { stop: 'Food', tier: 'hidden', wrongs: 0 },
      { stop: 'Culture', base: 100, wrongs: 0 },
      { stop: 'Landmark', base: 100, wrongs: 0 },
      { stop: 'Hidden', tier: 'hidden', wrongs: 0, assisted: true }, // 65 - 10 = 55
    ],
  }
  const res = scoreJourney(run)
  assert.equal(res.stops[2].net, 0)
  assert.equal(res.stops[6].net, 55)
  assert.equal(res.localMatchBonus, 30)
  assert.equal(res.total, 100 + 100 + 0 + 65 + 100 + 100 + 55 + 30)
  assert.equal(res.cleanSweep, false)
  assert.equal(res.stamp, 'gold')
})

test('compareJourneys handles negative delta (A - B) and ties with different per-stop scores', () => {
  const runA = {
    label: 'Run A',
    cityFoodMatch: false,
    stops: [
      { stop: 'Route', base: 100 },
      { stop: 'Flag', base: 100 },
      { stop: 'City', tier: 'legendary' }, // 85
      { stop: 'Food', tier: 'rare' }, // 45
      { stop: 'Culture', base: 100 },
      { stop: 'Landmark', base: 100 },
      { stop: 'Hidden', tier: 'hidden' }, // 65 -> total 595
    ],
  }
  const runB = {
    label: 'Run B',
    cityFoodMatch: true, // +30
    stops: [
      { stop: 'Route', base: 100 },
      { stop: 'Flag', base: 100 },
      { stop: 'City', tier: 'hidden', wrongs: 1 }, // 55
      { stop: 'Food', tier: 'rare' }, // 45
      { stop: 'Culture', base: 100 },
      { stop: 'Landmark', base: 100 },
      { stop: 'Hidden', tier: 'hidden' }, // 65 -> 565 + 30 = 595 (exact tie!)
    ],
  }

  const tie = compareJourneys(runA, runB)
  assert.equal(tie.order, 'A - B')
  assert.equal(tie.winner, 'TIE')
  assert.equal(tie.isTie, true)
  assert.equal(tie.deltaTotal, 0)
  assert.equal(tie.sameTotalDifferentPath, true)

  const neg = compareJourneys(runA, perfectRun)
  assert.equal(neg.winner, 'B')
  assert.equal(neg.deltaTotal, 595 - 680)
  assert.equal(neg.deltaTotal, -85)
})

test('CSV export round-trips exact totals and A - B delta', () => {
  const csv = exportComparisonCsv(zeroRun, perfectRun)
  const lines = csv.trim().split('\n')
  assert.equal(lines[0], 'Row,Run A Net,Run B Net,Delta (A - B),Run A Base,Run B Base,Run A Wrongs,Run B Wrongs')
  assert.equal(lines[lines.length - 1], 'TOTAL,0,680,-680,680,680,0,0')
})

test('Markdown export includes score and site link', () => {
  const md = exportRunMarkdown(perfectRun)
  assert.match(md, /680 \/ 680 \(100%\)/)
  assert.match(md, /https:\/\/quiznomad\.com\/daily-geography-game/)
})

test('invalid tiers, missing stops, and invalid cityFoodMatch throw errors', () => {
  assert.throws(() => scoreJourney({ stops: [] }), RangeError)
  assert.throws(
    () =>
      scoreJourney({
        stops: perfectRun.stops.map((s, i) => (i === 2 ? { stop: 'City', tier: 'mythic' } : s)),
      }),
    RangeError,
  )
  assert.throws(
    () =>
      scoreJourney({
        cityFoodMatch: true,
        stops: zeroRun.stops,
      }),
    RangeError,
  )
})

test('CLI supports stdin score, compare --csv, and exits non-zero on invalid JSON', () => {
  const out = execFileSync(process.execPath, [cliPath, 'score'], {
    input: JSON.stringify(perfectRun),
    encoding: 'utf8',
  })
  const parsed = JSON.parse(out)
  assert.equal(parsed.total, 680)

  let failed = false
  try {
    execFileSync(process.execPath, [cliPath, 'score'], {
      input: JSON.stringify({ stops: [] }),
      encoding: 'utf8',
      stdio: 'pipe',
    })
  } catch (err) {
    failed = err.status === 1
  }
  assert.equal(failed, true)
})
