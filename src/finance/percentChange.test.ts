import { describe, expect, it } from 'vitest'
import { percentChange } from './percentChange'

// Quando for fazer o exercício, troque `describe.skip` por `describe`.
describe('percentChange', () => {
  it('calcula aumento', () => {
    // de R$ 10,00 para R$ 12,00 → +20%
    expect(percentChange(1_200, 1_000)).toBe(20)
  })

  it('calcula queda', () => {
    // de R$ 10,00 para R$ 8,00 → -20%
    expect(percentChange(800, 1_000)).toBe(-20)
  })

  it('retorna 0 quando o valor não mudou', () => {
    expect(percentChange(5_000, 5_000)).toBe(0)
  })

  it('arredonda para 1 casa decimal', () => {
    expect(percentChange(400, 300)).toBe(33.3)
    expect(percentChange(500, 300)).toBe(66.7)
  })

  it('retorna null quando o anterior é 0 e o atual não (sem base para comparar)', () => {
    expect(percentChange(500, 0)).toBeNull()
    expect(percentChange(-500, 0)).toBeNull()
  })

  it('retorna 0 quando anterior e atual são 0', () => {
    expect(percentChange(0, 0)).toBe(0)
  })

  it('trata saldo negativo que melhorou como variação positiva', () => {
    // de -R$ 10,00 para -R$ 5,00: a dívida caiu pela metade → +50%
    expect(percentChange(-500, -1_000)).toBe(50)
  })

  it('trata saldo negativo que piorou como variação negativa', () => {
    // de -R$ 10,00 para -R$ 15,00: a dívida cresceu → -50%
    expect(percentChange(-1_500, -1_000)).toBe(-50)
  })

  it('calcula a virada de positivo para negativo', () => {
    // de R$ 10,00 para -R$ 10,00 → -200%
    expect(percentChange(-1_000, 1_000)).toBe(-200)
  })

  it('lança RangeError para valores que não são centavos inteiros', () => {
    expect(() => percentChange(100.5, 100)).toThrow(RangeError)
    expect(() => percentChange(100, Number.NaN)).toThrow(RangeError)
  })

  it('aceita valores negativos sem lançar erro', () => {
    expect(() => percentChange(-100, -200)).not.toThrow()
  })
})
