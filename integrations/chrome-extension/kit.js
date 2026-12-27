(function (globalScope) {
  const STOPS = ['Route', 'Flag', 'City', 'Food', 'Culture', 'Landmark', 'Hidden']
  const TIERS = {
    missed: 0,
    common: 10,
    uncommon: 25,
    rare: 45,
    hidden: 65,
    legendary: 85,
    secret: 100,
    fixed: 100,
  }
  const MAX_DAILY_SCORE = 680

  function resolveBase(tier) {
    const key = String(tier || '').trim().toLowerCase()
    if (!Object.prototype.hasOwnProperty.call(TIERS, key)) {
      throw new RangeError('Invalid rarity tier: ' + tier)
    }
    return TIERS[key]
  }

  function travelerRank(total, max) {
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

  function scoreJourney(run) {
    if (!run || !Array.isArray(run.stops) || run.stops.length !== 7) {
      throw new RangeError('Expected exactly 7 stops.')
    }
    const max = Number(run.max || MAX_DAILY_SCORE)
    const evaluated = run.stops.map((item, idx) => {
      const base = resolveBase(item.tier)
      const wrongs = Number(item.wrongs || 0)
      if (!Number.isInteger(wrongs) || wrongs < 0 || wrongs > 3) {
        throw new RangeError('Wrongs on ' + STOPS[idx] + ' must be an integer 0–3.')
      }
      const assisted = Boolean(item.assisted && idx === 6)
      const editorial = idx === 2 || idx === 3 || idx === 6
      const rawPenalty = wrongs * 10 + (assisted ? 10 : 0)
      const net = base === 0 ? 0 : Math.max(0, base - rawPenalty)
      const glyph =
        base === 0
          ? '⬜'
          : wrongs > 0 || assisted
            ? '🟧'
            : editorial
              ? base >= 65
                ? '💎'
                : '🟨'
              : '🟩'
      return { stop: STOPS[idx], base, wrongs, assisted, net, glyph }
    })

    const match = Boolean(run.cityFoodMatch)
    if (match && (evaluated[2].base === 0 || evaluated[3].base === 0)) {
      throw new RangeError('Local Match (+30) requires both City and Food stops to be answered.')
    }
    const bonus = match ? 30 : 0
    const total = evaluated.reduce((s, x) => s + x.net, bonus)
    const correct = evaluated.filter((x) => x.base > 0).length
    const cleanSweep = evaluated.every((x) => x.base > 0 && x.wrongs === 0 && !x.assisted)
    const stamp = correct >= 3 && total > 0 ? (bonus > 0 ? 'Gold Stamp' : 'Standard Stamp') : 'No Stamp'
    const rank = travelerRank(total, max)
    return {
      label: run.label || 'Run',
      stops: evaluated,
      bonus,
      total,
      max,
      pct: rank.pct,
      rankTitle: rank.title,
      cleanSweep,
      stamp,
      grid: evaluated.map((x) => x.glyph).join(''),
    }
  }

  function compareJourneys(aInput, bInput) {
    const a = scoreJourney(aInput)
    const b = scoreJourney(bInput)
    const delta = a.total - b.total
    const stopDeltas = STOPS.map((stop, i) => ({
      stop,
      netA: a.stops[i].net,
      netB: b.stops[i].net,
      delta: a.stops[i].net - b.stops[i].net,
    }))
    const diffStops = stopDeltas.filter((x) => x.delta !== 0).length
    return {
      order: 'A - B',
      winner: delta > 0 ? 'Run A leads' : delta < 0 ? 'Run B leads' : 'Exact Tie',
      sameTotalDifferentPath: delta === 0 && (diffStops > 0 || a.bonus !== b.bonus),
      delta,
      deltaBonus: a.bonus - b.bonus,
      runA: a,
      runB: b,
      stopDeltas,
    }
  }

  function toCsv(cmp) {
    const rows = [
      ['Row', 'Run A Net', 'Run B Net', 'Delta (A - B)', 'Run A Base', 'Run B Base', 'Run A Wrongs', 'Run B Wrongs'],
      ...cmp.stopDeltas.map((d, i) => [
        d.stop,
        d.netA,
        d.netB,
        d.delta,
        cmp.runA.stops[i].base,
        cmp.runB.stops[i].base,
        cmp.runA.stops[i].wrongs,
        cmp.runB.stops[i].wrongs,
      ]),
      ['Local Match Bonus', cmp.runA.bonus, cmp.runB.bonus, cmp.deltaBonus, '', '', '', ''],
      ['TOTAL', cmp.runA.total, cmp.runB.total, cmp.delta, cmp.runA.max, cmp.runB.max, '', ''],
    ]
    return rows.map((r) => r.join(',')).join('\n') + '\n'
  }

  function toMarkdown(cmp) {
    const sign = cmp.delta > 0 ? '+' + cmp.delta : String(cmp.delta)
    return [
      '# QuizNomad Score Comparison (Run A − Run B)',
      '',
      `- **Run A**: ${cmp.runA.total} / ${cmp.runA.max} (${cmp.runA.pct}%) · ${cmp.runA.rankTitle} · ${cmp.runA.stamp} · ${cmp.runA.grid}`,
      `- **Run B**: ${cmp.runB.total} / ${cmp.runB.max} (${cmp.runB.pct}%) · ${cmp.runB.rankTitle} · ${cmp.runB.stamp} · ${cmp.runB.grid}`,
      `- **Difference (A − B)**: ${sign} (${cmp.winner}${cmp.sameTotalDifferentPath ? ' — different stop paths' : ''})`,
      '',
      '| Stop | Run A | Run B | Delta (A − B) |',
      '| --- | ---: | ---: | ---: |',
      ...cmp.stopDeltas.map((d) => `| ${d.stop} | ${d.netA} | ${d.netB} | ${d.delta > 0 ? '+' + d.delta : d.delta} |`),
      `| Local Match Bonus | +${cmp.runA.bonus} | +${cmp.runB.bonus} | ${cmp.deltaBonus > 0 ? '+' + cmp.deltaBonus : cmp.deltaBonus} |`,
      `| **TOTAL** | **${cmp.runA.total}** | **${cmp.runB.total}** | **${sign}** |`,
      '',
      'Play today’s free 7-stop Daily Journey at https://quiznomad.com/daily-geography-game',
    ].join('\n') + '\n'
  }

  globalScope.QuizNomadScoreKit = { STOPS, TIERS, scoreJourney, compareJourneys, toCsv, toMarkdown }
})(typeof window !== 'undefined' ? window : globalThis)
