import { describe, expect, it } from 'vitest'
import { countActiveFilters, emptyFilters, escapeLike, filtersToParams, parseFilters, type TransactionFilters } from './filters'

const full: TransactionFilters = {
  from: '2026-01-01',
  to: '2026-12-31',
  type: 'expense',
  categoryId: '610623c3-a9c0-496b-8038-4a83072ab8f0',
  accountId: '7f0e4f32-e5ff-4005-8157-015388307ce3',
  minCents: 1_000,
  maxCents: 250_050,
  search: 'mercado',
}

describe('parseFilters / filtersToParams', () => {
  it('ida e volta pela URL preserva todos os filtros', () => {
    expect(parseFilters(filtersToParams(full))).toEqual(full)
  })

  it('URL sem parâmetros vira filtros vazios', () => {
    expect(parseFilters(new URLSearchParams())).toEqual(emptyFilters)
  })

  it('filtros vazios geram URL vazia', () => {
    expect(filtersToParams(emptyFilters).toString()).toBe('')
  })

  it('descarta valores inválidos editados à mão na URL', () => {
    const params = new URLSearchParams('de=ontem&tipo=xpto&categoria=123&min=abc&ate=2026-13')
    expect(parseFilters(params)).toEqual(emptyFilters)
  })

  it('limita e apara o texto de busca', () => {
    const params = new URLSearchParams({ busca: `  ${'a'.repeat(150)}  ` })
    expect(parseFilters(params).search).toHaveLength(100)
  })
})

describe('countActiveFilters', () => {
  it('conta só os filtros preenchidos', () => {
    expect(countActiveFilters(emptyFilters)).toBe(0)
    expect(countActiveFilters({ ...emptyFilters, type: 'income', search: 'x' })).toBe(2)
    expect(countActiveFilters(full)).toBe(8)
  })
})

describe('escapeLike', () => {
  it('escapa curingas do LIKE', () => {
    expect(escapeLike('50%_off')).toBe('50\\%\\_off')
    expect(escapeLike('a\\b')).toBe('a\\\\b')
    expect(escapeLike('mercado')).toBe('mercado')
  })
})
