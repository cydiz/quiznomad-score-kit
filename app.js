(function () {
  const Kit = window.QuizNomadScoreKit
  const TIER_OPTIONS = [
    ['fixed', 'Fixed / Single (100)'],
    ['secret', 'Secret (100)'],
    ['legendary', 'Legendary (85)'],
    ['hidden', 'Hidden (65)'],
    ['rare', 'Rare (45)'],
    ['uncommon', 'Uncommon (25)'],
    ['common', 'Common (10)'],
    ['missed', 'Missed / Skipped (0)'],
  ]

  const PRESETS = {
    balanced: {
      a: {
        cityFoodMatch: true,
        hint: false,
        stops: [
          ['fixed', 0], ['fixed', 0], ['legendary', 0], ['hidden', 2], ['fixed', 0], ['fixed', 0], ['hidden', 0],
        ],
      },
      b: {
        cityFoodMatch: true,
        hint: false,
        stops: [
          ['fixed', 0], ['fixed', 0], ['legendary', 0], ['hidden', 0], ['fixed', 0], ['fixed', 0], ['secret', 0],
        ],
      },
    },
    tie: {
      a: {
        cityFoodMatch: false,
        hint: false,
        stops: [
          ['fixed', 0], ['fixed', 0], ['legendary', 0], ['rare', 0], ['fixed', 0], ['fixed', 0], ['hidden', 0],
        ],
      },
      b: {
        cityFoodMatch: true,
        hint: false,
        stops: [
          ['fixed', 0], ['fixed', 0], ['hidden', 1], ['rare', 0], ['fixed', 0], ['fixed', 0], ['hidden', 0],
        ],
      },
    },
    zeroVsMax: {
      a: {
        cityFoodMatch: false,
        hint: false,
        stops: [
          ['missed', 0], ['missed', 0], ['missed', 0], ['missed', 0], ['missed', 0], ['missed', 0], ['missed', 0],
        ],
      },
      b: {
        cityFoodMatch: true,
        hint: false,
        stops: [
          ['fixed', 0], ['fixed', 0], ['legendary', 0], ['hidden', 0], ['fixed', 0], ['fixed', 0], ['secret', 0],
        ],
      },
    },
  }

  let latestComparison = null

  function buildForm(side) {
    const container = document.getElementById('stops-' + side)
    container.innerHTML = ''
    Kit.STOPS.forEach((stop, idx) => {
      const row = document.createElement('div')
      row.className = 'stop-row'

      const lbl = document.createElement('label')
      lbl.textContent = (idx + 1) + '. ' + stop
      lbl.htmlFor = side + '-tier-' + idx

      const sel = document.createElement('select')
      sel.id = side + '-tier-' + idx
      TIER_OPTIONS.forEach(([val, text]) => {
        const opt = document.createElement('option')
        opt.value = val
        opt.textContent = text
        sel.appendChild(opt)
      })

      const wrongs = document.createElement('input')
      wrongs.type = 'number'
      wrongs.id = side + '-wrongs-' + idx
      wrongs.min = '0'
      wrongs.max = '3'
      wrongs.step = '1'
      wrongs.value = '0'
      wrongs.title = 'Distinct wrong confirmations (-10 each)'

      sel.addEventListener('change', recalc)
      wrongs.addEventListener('input', recalc)

      row.appendChild(lbl)
      row.appendChild(sel)
      row.appendChild(wrongs)
      container.appendChild(row)
    })
  }

  function applySide(side, data) {
    data.stops.forEach(([tier, w], idx) => {
      document.getElementById(side + '-tier-' + idx).value = tier
      document.getElementById(side + '-wrongs-' + idx).value = String(w)
    })
    document.getElementById(side + '-match').checked = Boolean(data.cityFoodMatch)
    document.getElementById(side + '-hint').checked = Boolean(data.hint)
  }

  function readSide(side, label) {
    const hint = document.getElementById(side + '-hint').checked
    return {
      label,
      cityFoodMatch: document.getElementById(side + '-match').checked,
      stops: Kit.STOPS.map((stop, idx) => ({
        stop,
        tier: document.getElementById(side + '-tier-' + idx).value,
        wrongs: Number(document.getElementById(side + '-wrongs-' + idx).value),
        assisted: idx === 6 ? hint : false,
      })),
    }
  }

  function recalc() {
    const errEl = document.getElementById('error-box')
    try {
      const cmp = Kit.compareJourneys(readSide('a', 'Run A'), readSide('b', 'Run B'))
      latestComparison = cmp
      errEl.classList.remove('show')
      errEl.textContent = ''

      document.getElementById('kpi-a').textContent = cmp.runA.total + ' / ' + cmp.runA.max
      document.getElementById('kpi-a-sub').textContent =
        cmp.runA.pct + '% · ' + cmp.runA.rankTitle + ' · ' + cmp.runA.stamp + ' · ' + cmp.runA.grid

      document.getElementById('kpi-b').textContent = cmp.runB.total + ' / ' + cmp.runB.max
      document.getElementById('kpi-b-sub').textContent =
        cmp.runB.pct + '% · ' + cmp.runB.rankTitle + ' · ' + cmp.runB.stamp + ' · ' + cmp.runB.grid

      const sign = cmp.delta > 0 ? '+' + cmp.delta : String(cmp.delta)
      document.getElementById('kpi-delta').textContent = sign + ' pts'
      document.getElementById('kpi-delta-sub').textContent =
        cmp.winner + (cmp.sameTotalDifferentPath ? ' (same total, different stop paths)' : ' (Run A − Run B)')

      const tbody = document.getElementById('diff-rows')
      tbody.innerHTML = ''
      cmp.stopDeltas.forEach((d) => {
        const tr = document.createElement('tr')
        const ds = d.delta > 0 ? '+' + d.delta : String(d.delta)
        tr.innerHTML = `<td>${d.stop}</td><td>${d.netA}</td><td>${d.netB}</td><td>${ds}</td>`
        tbody.appendChild(tr)
      })
      const bonusTr = document.createElement('tr')
      const bs = cmp.deltaBonus > 0 ? '+' + cmp.deltaBonus : String(cmp.deltaBonus)
      bonusTr.innerHTML = `<td>Local Match Bonus</td><td>+${cmp.runA.bonus}</td><td>+${cmp.runB.bonus}</td><td>${bs}</td>`
      tbody.appendChild(bonusTr)

      const totalTr = document.createElement('tr')
      totalTr.innerHTML = `<td><strong>TOTAL</strong></td><td><strong>${cmp.runA.total}</strong></td><td><strong>${cmp.runB.total}</strong></td><td><strong>${sign}</strong></td>`
      tbody.appendChild(totalTr)
    } catch (err) {
      latestComparison = null
      errEl.textContent = err instanceof Error ? err.message : String(err)
      errEl.classList.add('show')
    }
  }

  function downloadFile(filename, content, mime) {
    if (!latestComparison) return
    const blob = new Blob([content], { type: mime })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  document.addEventListener('DOMContentLoaded', () => {
    buildForm('a')
    buildForm('b')
    ;['a-match', 'a-hint', 'b-match', 'b-hint'].forEach((id) => {
      document.getElementById(id).addEventListener('change', recalc)
    })

    document.getElementById('preset-balanced').addEventListener('click', () => {
      applySide('a', PRESETS.balanced.a)
      applySide('b', PRESETS.balanced.b)
      recalc()
    })
    document.getElementById('preset-tie').addEventListener('click', () => {
      applySide('a', PRESETS.tie.a)
      applySide('b', PRESETS.tie.b)
      recalc()
    })
    document.getElementById('preset-zero').addEventListener('click', () => {
      applySide('a', PRESETS.zeroVsMax.a)
      applySide('b', PRESETS.zeroVsMax.b)
      recalc()
    })
    document.getElementById('btn-csv').addEventListener('click', () => {
      if (latestComparison) {
        downloadFile('quiznomad-comparison.csv', Kit.toCsv(latestComparison), 'text/csv;charset=utf-8')
      }
    })
    document.getElementById('btn-md').addEventListener('click', () => {
      if (latestComparison) {
        downloadFile('quiznomad-comparison.md', Kit.toMarkdown(latestComparison), 'text/markdown;charset=utf-8')
      }
    })

    applySide('a', PRESETS.balanced.a)
    applySide('b', PRESETS.balanced.b)
    recalc()
  })
})()
