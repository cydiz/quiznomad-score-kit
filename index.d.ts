export type StopName = 'Route' | 'Flag' | 'City' | 'Food' | 'Culture' | 'Landmark' | 'Hidden'

export type RarityTierName =
  | 'missed'
  | 'common'
  | 'uncommon'
  | 'rare'
  | 'hidden'
  | 'legendary'
  | 'secret'
  | 'fixed'

export interface StopInput {
  stop?: StopName
  tier?: RarityTierName
  base?: number
  wrongs?: number
  assisted?: boolean
  editorial?: boolean
}

export interface JourneyInput {
  label?: string
  max?: number
  cityFoodMatch?: boolean
  stops: StopInput[]
}

export interface EvaluatedStop {
  stop: StopName
  base: number
  wrongs: number
  assisted: boolean
  editorial: boolean
  penalty: number
  net: number
  cell: 'gem' | 'clean' | 'safe' | 'recovered' | 'missed'
  glyph: string
}

export interface ScoredJourney {
  version: 'scoring-v2'
  label: string
  stops: EvaluatedStop[]
  correctStops: number
  totalWrongs: number
  usedHint: boolean
  localMatchBonus: number
  total: number
  max: number
  pct: number
  cleanSweep: boolean
  stamp: 'none' | 'standard' | 'gold'
  rankTitle: string
  spoilerFreeGrid: string
}

export interface JourneyComparison {
  order: 'A - B'
  winner: 'A' | 'B' | 'TIE'
  isTie: boolean
  sameTotalDifferentPath: boolean
  deltaTotal: number
  deltaBonus: number
  deltaPctPoints: number
  runA: ScoredJourney
  runB: ScoredJourney
  stopDeltas: Array<{
    stop: StopName
    netA: number
    netB: number
    delta: number
  }>
}

export declare const STOPS: readonly StopName[]
export declare const RARITY_TIERS: Readonly<Record<RarityTierName, number>>
export declare const VALID_BASE_POINTS: readonly number[]
export declare const MAX_DAILY_SCORE: 680
export declare const LOCAL_MATCH_BONUS: 30
export declare const WRONG_PENALTY: 10
export declare const HINT_PENALTY: 10
export declare const STAMP_MIN_CORRECT: 3

export declare function resolveBasePoints(tierOrPoints: RarityTierName | number): number
export declare function travelerRank(total: number, max?: number): { pct: number; title: string }
export declare function scoreJourney(run: JourneyInput): ScoredJourney
export declare function compareJourneys(runA: JourneyInput, runB: JourneyInput): JourneyComparison
export declare function exportComparisonCsv(runA: JourneyInput, runB: JourneyInput): string
export declare function exportRunMarkdown(run: JourneyInput): string
