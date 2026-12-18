import { describe, expect, it } from 'vitest'
import {
  classify,
  comparisonPeriod,
  currentPeriod,
  elapsed,
  formatComparison,
  formatPeriod,
  isSingleMonth,
  parsePeriod,
  periodToParams,
  previousPeriod,
  shiftPeriod,
} from './period'

const today = '2026-12-18'

describe('parsePeriod', () => {
  it('sem parâmetros abre no mês atual', () => {
    expect(parsePeriod(new URLSearchParams(), today)).toEqual({ kind: 'month', from: '2026-12-01', to: '2026-12-31' })
  })

  it('reconhece mês, trimestre e ano do calendário', () => {
    expect(parsePeriod(new URLSearchParams('de=2026-02-01&ate=2026-02-28'), today).kind).toBe('month')
    expect(parsePeriod(new URLSearchParams('de=2026-10-01&ate=2026-12-31'), today).kind).toBe('quarter')
    expect(parsePeriod(new URLSearchParams('de=2026-01-01&ate=2026-12-31'), today).kind).toBe('year')
  })

  it('intervalo fora do calendário é personalizado', () => {
    expect(parsePeriod(new URLSearchParams('de=2026-12-05&ate=2026-12-18'), today).kind).toBe('custom')
    // três meses que não começam num trimestre
    expect(parsePeriod(new URLSearchParams('de=2026-02-01&ate=2026-04-30'), today).kind).toBe('custom')
  })

  it('datas inválidas ou invertidas caem no mês atual', () => {
    const fallback = currentPeriod(today)
    expect(parsePeriod(new URLSearchParams('de=2026-02-30&ate=2026-03-10'), today)).toEqual(fallback)
    expect(parsePeriod(new URLSearchParams('de=2026-12-10&ate=2026-12-01'), today)).toEqual(fallback)
    expect(parsePeriod(new URLSearchParams('de=ontem&ate=hoje'), today)).toEqual(fallback)
  })

  it('ida e volta pela URL preserva o período', () => {
    const period = classify('2026-03-04', '2026-05-09')
    expect(parsePeriod(periodToParams(period), today)).toEqual(period)
  })
})

describe('shiftPeriod / previousPeriod', () => {
  it('mês anterior atravessa a virada do ano', () => {
    expect(previousPeriod(currentPeriod('2026-01-10'))).toEqual({ kind: 'month', from: '2025-12-01', to: '2025-12-31' })
  })

  it('fevereiro termina no dia certo, inclusive em ano bissexto', () => {
    expect(shiftPeriod(currentPeriod('2028-01-15'), 1).to).toBe('2028-02-29')
    expect(shiftPeriod(currentPeriod('2027-01-15'), 1).to).toBe('2027-02-28')
  })

  it('trimestre e ano andam pelo calendário', () => {
    expect(previousPeriod(currentPeriod(today, 'quarter'))).toEqual({ kind: 'quarter', from: '2026-07-01', to: '2026-09-30' })
    expect(shiftPeriod(currentPeriod('2026-11-02', 'quarter'), 1)).toEqual({ kind: 'quarter', from: '2027-01-01', to: '2027-03-31' })
    expect(previousPeriod(currentPeriod(today, 'year'))).toEqual({ kind: 'year', from: '2025-01-01', to: '2025-12-31' })
  })

  it('personalizado anda o próprio tamanho, sem buraco nem sobreposição', () => {
    const period = classify('2026-12-05', '2026-12-18') // 14 dias
    expect(previousPeriod(period)).toEqual({ kind: 'custom', from: '2026-11-21', to: '2026-12-04' })
    expect(shiftPeriod(period, 1)).toEqual({ kind: 'custom', from: '2026-12-19', to: '2027-01-01' })
  })
})

describe('comparisonPeriod / elapsed', () => {
  it('mês em andamento compara com o mesmo trecho do mês anterior', () => {
    const december = currentPeriod(today)
    const base = comparisonPeriod(december, today)
    expect(base).toEqual({ kind: 'month', from: '2026-11-01', to: '2026-11-18' })
    expect(formatComparison(base, previousPeriod(december))).toBe('1–18 nov')
    expect(elapsed(december, today)).toEqual({ kind: 'month', from: '2026-12-01', to: '2026-12-18' })
  })

  it('o trecho não passa do fim do período anterior', () => {
    // 31 de março: fevereiro só tem 28 dias
    expect(comparisonPeriod(currentPeriod('2027-03-31'), '2027-03-31').to).toBe('2027-02-28')
  })

  it('período encerrado compara com o anterior inteiro', () => {
    const november = classify('2026-11-01', '2026-11-30')
    const base = comparisonPeriod(november, today)
    expect(base).toEqual({ kind: 'month', from: '2026-10-01', to: '2026-10-31' })
    expect(formatComparison(base, previousPeriod(november))).toBe('out 2026')
    expect(elapsed(november, today)).toEqual(november)
  })
})

describe('isSingleMonth', () => {
  it('só o período mensal mostra orçamentos', () => {
    expect(isSingleMonth(currentPeriod(today))).toBe(true)
    expect(isSingleMonth(currentPeriod(today, 'quarter'))).toBe(false)
    expect(isSingleMonth(classify('2026-12-01', '2026-12-15'))).toBe(false)
  })
})

describe('formatPeriod', () => {
  it('escreve cada tipo de período em português', () => {
    expect(formatPeriod(currentPeriod(today))).toBe('dezembro de 2026')
    expect(formatPeriod(currentPeriod(today, 'quarter'))).toBe('4º trimestre de 2026')
    expect(formatPeriod(currentPeriod(today, 'year'))).toBe('2026')
    expect(formatPeriod(classify('2026-12-05', '2026-12-18'))).toBe('5 dez – 18 dez 2026')
    expect(formatPeriod(classify('2025-11-20', '2026-01-10'))).toBe('20 nov 2025 – 10 jan 2026')
  })
})
