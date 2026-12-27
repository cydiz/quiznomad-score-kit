#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import {
  scoreJourney,
  compareJourneys,
  exportComparisonCsv,
  exportRunMarkdown,
} from '../index.js'

const VERSION = '1.0.0'

function usage() {
  return [
    'quiznomad-score-kit v' + VERSION + ' — Offline score & rarity comparator for QuizNomad (scoring v2)',
    '',
    'Usage:',
    '  quiznomad-score-kit score --file <run.json> [--md]',
    '  quiznomad-score-kit score < run.json',
    '  quiznomad-score-kit compare --a <runA.json> --b <runB.json> [--csv]',
    '  quiznomad-score-kit --version',
    '  quiznomad-score-kit --help',
    '',
    'Notes:',
    '  - Signed difference is strictly (Run A - Run B).',
    '  - 100% offline companion utility; does not call QuizNomad servers or submit rankings.',
    '  - Play free at https://quiznomad.com/daily-geography-game',
  ].join('\n')
}

function readJson(filePath) {
  const raw = filePath ? readFileSync(filePath, 'utf8') : readFileSync(0, 'utf8')
  return JSON.parse(raw)
}

function getFlag(args, name) {
  const idx = args.indexOf(name)
  if (idx === -1) return undefined
  if (idx + 1 >= args.length) {
    throw new Error(`Missing value after ${name}`)
  }
  return args[idx + 1]
}

function main() {
  const args = process.argv.slice(2)
  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    process.stdout.write(usage() + '\n')
    process.exit(0)
  }
  if (args.includes('--version') || args.includes('-v')) {
    process.stdout.write(VERSION + '\n')
    process.exit(0)
  }

  const cmd = args[0]
  if (cmd === 'score') {
    const file = getFlag(args, '--file')
    const data = readJson(file)
    if (args.includes('--md')) {
      process.stdout.write(exportRunMarkdown(data))
    } else {
      process.stdout.write(JSON.stringify(scoreJourney(data), null, 2) + '\n')
    }
    return
  }

  if (cmd === 'compare') {
    const fileA = getFlag(args, '--a')
    const fileB = getFlag(args, '--b')
    if (!fileA || !fileB) {
      throw new Error('compare requires both --a <runA.json> and --b <runB.json>.')
    }
    const a = readJson(fileA)
    const b = readJson(fileB)
    if (args.includes('--csv')) {
      process.stdout.write(exportComparisonCsv(a, b))
    } else {
      process.stdout.write(JSON.stringify(compareJourneys(a, b), null, 2) + '\n')
    }
    return
  }

  throw new Error(`Unknown command "${cmd}". Run with --help for usage.`)
}

try {
  main()
} catch (err) {
  process.stderr.write(`Error: ${err instanceof Error ? err.message : String(err)}\n`)
  process.exit(1)
}
