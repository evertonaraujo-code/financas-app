import { describe, expect, it } from 'vitest'
import { centsToInput, formatCents, parseMoneyInput } from './money'

// Intl usa espaço não separável entre "R$" e o número
const normalize = (s: string) => s.replace(/\s/g, ' ')

describe('formatCents', () => {
  it('formata em reais', () => {
    expect(normalize(formatCents(123_456))).toBe('R$ 1.234,56')
    expect(normalize(formatCents(5))).toBe('R$ 0,05')
    expect(normalize(formatCents(0))).toBe('R$ 0,00')
  })

  it('formata negativos', () => {
    expect(normalize(formatCents(-1_050))).toBe('-R$ 10,50')
  })
})

describe('parseMoneyInput', () => {
  it.each([
    ['1234,56', 123_456],
    ['1.234,56', 123_456],
    ['R$ 1.234,56', 123_456],
    ['1234.56', 123_456],
    ['1234', 123_400],
    ['0,5', 50],
    ['0,05', 5],
    ['1.000.000', 100_000_000],
    [' 12,90 ', 1_290],
  ])('converte "%s" em %i centavos', (input, expected) => {
    expect(parseMoneyInput(input)).toBe(expected)
  })

  it.each(['', 'abc', '12,345', '1,2,3', '-10', '12.'])('rejeita "%s"', (input) => {
    expect(parseMoneyInput(input)).toBeNull()
  })

  it('não sofre erro de ponto flutuante', () => {
    // parseFloat('0.29') * 100 = 28.999999999999996
    expect(parseMoneyInput('0,29')).toBe(29)
    expect(parseMoneyInput('1,15')).toBe(115)
  })
})

describe('centsToInput', () => {
  it('converte centavos de volta para o formato do campo', () => {
    expect(centsToInput(123_456)).toBe('1234,56')
    expect(centsToInput(5)).toBe('0,05')
    expect(centsToInput(100)).toBe('1,00')
  })
})
