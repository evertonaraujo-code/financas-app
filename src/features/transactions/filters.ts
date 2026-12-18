import { parseMoneyInput } from '../../lib/money'

/**
 * Filtros da lista de transações. Ficam na URL (?de=...&ate=...), então
 * o usuário pode recarregar a página, voltar no navegador ou compartilhar o link.
 */
export interface TransactionFilters {
  from: string | null
  to: string | null
  type: 'income' | 'expense' | null
  categoryId: string | null
  accountId: string | null
  minCents: number | null
  maxCents: number | null
  search: string
}

export const emptyFilters: TransactionFilters = {
  from: null,
  to: null,
  type: null,
  categoryId: null,
  accountId: null,
  minCents: null,
  maxCents: null,
  search: '',
}

const isoDate = /^\d{4}-\d{2}-\d{2}$/
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const keys = {
  from: 'de',
  to: 'ate',
  type: 'tipo',
  categoryId: 'categoria',
  accountId: 'conta',
  min: 'min',
  max: 'max',
  search: 'busca',
} as const

/** Lê os filtros da URL, descartando valores inválidos (a URL pode ter sido editada à mão). */
export function parseFilters(params: URLSearchParams): TransactionFilters {
  const date = (key: string) => {
    const value = params.get(key)
    return value !== null && isoDate.test(value) ? value : null
  }
  const id = (key: string) => {
    const value = params.get(key)
    return value !== null && uuid.test(value) ? value : null
  }
  const money = (key: string) => {
    const value = params.get(key)
    return value === null ? null : parseMoneyInput(value)
  }
  const type = params.get(keys.type)

  return {
    from: date(keys.from),
    to: date(keys.to),
    type: type === 'income' || type === 'expense' ? type : null,
    categoryId: id(keys.categoryId),
    accountId: id(keys.accountId),
    minCents: money(keys.min),
    maxCents: money(keys.max),
    search: (params.get(keys.search) ?? '').trim().slice(0, 100),
  }
}

/** Escreve os filtros na URL, omitindo os vazios para o link ficar curto. */
export function filtersToParams(filters: TransactionFilters): URLSearchParams {
  const params = new URLSearchParams()
  if (filters.from !== null) params.set(keys.from, filters.from)
  if (filters.to !== null) params.set(keys.to, filters.to)
  if (filters.type !== null) params.set(keys.type, filters.type)
  if (filters.categoryId !== null) params.set(keys.categoryId, filters.categoryId)
  if (filters.accountId !== null) params.set(keys.accountId, filters.accountId)
  if (filters.minCents !== null) params.set(keys.min, centsToParam(filters.minCents))
  if (filters.maxCents !== null) params.set(keys.max, centsToParam(filters.maxCents))
  if (filters.search !== '') params.set(keys.search, filters.search)
  return params
}

function centsToParam(cents: number): string {
  return `${Math.trunc(cents / 100)},${String(cents % 100).padStart(2, '0')}`
}

export function countActiveFilters(filters: TransactionFilters): number {
  return Object.entries(filters).filter(([, value]) => value !== null && value !== '').length
}

/**
 * Escapa os curingas do LIKE (% e _) e a barra invertida, para que uma busca
 * por "50%" procure o texto "50%" e não "50 seguido de qualquer coisa".
 */
export function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (char) => `\\${char}`)
}
