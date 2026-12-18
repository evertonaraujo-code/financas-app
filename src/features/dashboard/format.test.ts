import { describe, expect, it } from 'vitest'
import { formatCompactCents, formatPercent, niceScale } from './format'

describe('formatPercent', () => {
  it('usa vírgula, uma casa e nunca mostra sinal', () => {
    expect(formatPercent(12.3)).toBe('12,3%')
    expect(formatPercent(-4)).toBe('4,0%')
  })
})

describe('formatCompactCents', () => {
  // O Intl separa "mil" com espaço não separável (U+00A0); normalizamos para comparar.
  const compact = (cents: number) => formatCompactCents(cents).replace(/\u00a0/g, ' ')

  it('abrevia milhares em português', () => {
    expect(compact(0)).toBe('R$ 0')
    expect(compact(250_000)).toBe('R$ 2,5 mil')
    expect(compact(1_000_000)).toBe('R$ 10 mil')
  })
})

describe('niceScale', () => {
  it('arredonda o topo para um passo redondo', () => {
    expect(niceScale(873_000)).toEqual({ max: 1_000_000, step: 250_000 })
    expect(niceScale(1_150_000)).toEqual({ max: 1_500_000, step: 500_000 })
  })

  it('o topo nunca fica abaixo do maior valor', () => {
    for (const value of [1, 99, 12_345, 987_654, 31_000_000]) {
      expect(niceScale(value).max).toBeGreaterThanOrEqual(value)
    }
  })

  it('sem dados ainda desenha uma escala', () => {
    expect(niceScale(0).max).toBeGreaterThan(0)
  })
})
