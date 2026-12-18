import { describe, expect, it } from 'vitest'
import { formatDateBR, todayISO } from './dates'

describe('todayISO', () => {
  it('usa a data local com zeros à esquerda', () => {
    expect(todayISO(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })
})

describe('formatDateBR', () => {
  it('converte para dd/mm/aaaa', () => {
    expect(formatDateBR('2026-12-18')).toBe('18/12/2026')
  })
})
