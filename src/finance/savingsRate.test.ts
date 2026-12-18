import { describe, expect, it } from 'vitest'
import { savingsRate } from './savingsRate'

// Quando for fazer o exercício, troque `describe.skip` por `describe`.
describe('savingsRate', () => {
  it('calcula a taxa quando sobra dinheiro', () => {
    // ganhou R$ 5.000,00 e gastou R$ 4.000,00 → poupou 20%
    expect(savingsRate(500_000, 400_000)).toBe(20)
  })

  it('retorna 0 quando gastou exatamente o que ganhou', () => {
    expect(savingsRate(300_000, 300_000)).toBe(0)
  })

  it('retorna 100 quando não teve despesas', () => {
    expect(savingsRate(300_000, 0)).toBe(100)
  })

  it('retorna taxa negativa quando gastou mais do que ganhou', () => {
    // ganhou R$ 4.000,00 e gastou R$ 5.000,00 → -25%
    expect(savingsRate(400_000, 500_000)).toBe(-25)
  })

  it('arredonda para 1 casa decimal', () => {
    // 1/3 de 100 = 33,333... → 33,3
    expect(savingsRate(300, 200)).toBe(33.3)
    // 2/3 de 100 = 66,666... → 66,7
    expect(savingsRate(300, 100)).toBe(66.7)
  })

  it('retorna null quando não houve receita (evita divisão por zero)', () => {
    expect(savingsRate(0, 0)).toBeNull()
    expect(savingsRate(0, 10_000)).toBeNull()
  })

  it('lança RangeError para valores negativos', () => {
    expect(() => savingsRate(-100, 50)).toThrow(RangeError)
    expect(() => savingsRate(100, -50)).toThrow(RangeError)
  })

  it('lança RangeError para valores que não são centavos inteiros', () => {
    expect(() => savingsRate(100.5, 50)).toThrow(RangeError)
    expect(() => savingsRate(100, Number.NaN)).toThrow(RangeError)
  })
})
