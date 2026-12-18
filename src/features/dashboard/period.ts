/**
 * Período analisado pelo dashboard. Fica na URL (?de=2026-12-01&ate=2026-12-31),
 * como os filtros da tela de transações.
 *
 * Toda a conta de datas usa strings "AAAA-MM-DD" e Date.UTC, nunca o fuso
 * local: assim "1º de dezembro" nunca vira "30 de novembro" por causa do horário.
 */
export type PeriodKind = 'month' | 'quarter' | 'year' | 'custom'

export interface Period {
  kind: PeriodKind
  from: string
  to: string
}

const isoDate = /^\d{4}-\d{2}-\d{2}$/
const DAY_MS = 86_400_000

const monthNames = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
]
const monthShort = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

function parts(iso: string): [number, number, number] {
  const [y, m, d] = iso.split('-').map(Number)
  return [y ?? 0, m ?? 1, d ?? 1]
}

function toISO(y: number, m: number, d: number): string {
  const date = new Date(Date.UTC(y, m - 1, d))
  return date.toISOString().slice(0, 10)
}

function lastDayOfMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate()
}

function isValidISO(value: string): boolean {
  if (!isoDate.test(value)) return false
  const [y, m, d] = parts(value)
  return toISO(y, m, d) === value
}

function daysBetween(from: string, to: string): number {
  const [fy, fm, fd] = parts(from)
  const [ty, tm, td] = parts(to)
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / DAY_MS)
}

function addDays(iso: string, days: number): string {
  const [y, m, d] = parts(iso)
  return toISO(y, m, d + days)
}

export function monthPeriod(y: number, m: number): Period {
  return { kind: 'month', from: toISO(y, m, 1), to: toISO(y, m, lastDayOfMonth(y, m)) }
}

export function quarterPeriod(y: number, q: number): Period {
  const first = (q - 1) * 3 + 1
  return { kind: 'quarter', from: toISO(y, first, 1), to: toISO(y, first + 2, lastDayOfMonth(y, first + 2)) }
}

export function yearPeriod(y: number): Period {
  return { kind: 'year', from: toISO(y, 1, 1), to: toISO(y, 12, 31) }
}

/** Descobre se um intervalo é exatamente um mês, trimestre ou ano do calendário. */
export function classify(from: string, to: string): Period {
  const [fy, fm, fd] = parts(from)
  const [ty, tm, td] = parts(to)
  const startsMonth = fd === 1
  const endsMonth = td === lastDayOfMonth(ty, tm)

  if (startsMonth && endsMonth && fy === ty) {
    if (fm === tm) return { kind: 'month', from, to }
    if (fm === 1 && tm === 12) return { kind: 'year', from, to }
    if (tm - fm === 2 && (fm - 1) % 3 === 0) return { kind: 'quarter', from, to }
  }
  return { kind: 'custom', from, to }
}

/** Período padrão: o mês de hoje. */
export function currentPeriod(today: string, kind: Exclude<PeriodKind, 'custom'> = 'month'): Period {
  const [y, m] = parts(today)
  if (kind === 'year') return yearPeriod(y)
  if (kind === 'quarter') return quarterPeriod(y, Math.ceil(m / 3))
  return monthPeriod(y, m)
}

/** Lê o período da URL. Datas ausentes, inválidas ou invertidas caem no mês atual. */
export function parsePeriod(params: URLSearchParams, today: string): Period {
  const from = params.get('de')
  const to = params.get('ate')
  if (from === null || to === null || !isValidISO(from) || !isValidISO(to) || from > to) {
    return currentPeriod(today)
  }
  return classify(from, to)
}

export function periodToParams(period: Period): URLSearchParams {
  return new URLSearchParams({ de: period.from, ate: period.to })
}

/**
 * Anda um período para trás (-1) ou para frente (+1).
 * Mês, trimestre e ano andam pelo calendário; personalizado anda o próprio tamanho.
 */
export function shiftPeriod(period: Period, direction: 1 | -1): Period {
  const [y, m] = parts(period.from)
  switch (period.kind) {
    case 'month': {
      const index = y * 12 + (m - 1) + direction
      return monthPeriod(Math.floor(index / 12), (index % 12) + 1)
    }
    case 'quarter': {
      const index = y * 4 + Math.floor((m - 1) / 3) + direction
      return quarterPeriod(Math.floor(index / 4), (index % 4) + 1)
    }
    case 'year':
      return yearPeriod(y + direction)
    case 'custom': {
      const length = daysBetween(period.from, period.to) + 1
      return { kind: 'custom', from: addDays(period.from, length * direction), to: addDays(period.to, length * direction) }
    }
  }
}

/** O período de mesmo tamanho imediatamente anterior (base da variação percentual). */
export function previousPeriod(period: Period): Period {
  return shiftPeriod(period, -1)
}

/** Orçamentos são mensais: só fazem sentido quando o período é um único mês. */
export function isSingleMonth(period: Period): boolean {
  return period.kind === 'month'
}

/** Hoje cai dentro do período (o período ainda está em andamento). */
export function containsToday(period: Period, today: string): boolean {
  return period.from <= today && today <= period.to
}

/**
 * Intervalo realmente usado nas contas do período: um período em andamento
 * só vai até hoje (lançamentos futuros não contam como "já aconteceu").
 */
export function elapsed(period: Period, today: string): Period {
  return containsToday(period, today) ? { ...period, to: today } : period
}

/**
 * Base de comparação justa. Período encerrado: o anterior inteiro.
 * Período em andamento (ex.: 1 a 18 de dezembro): o mesmo trecho do anterior
 * (1 a 18 de novembro), para não comparar meio mês com um mês inteiro.
 */
export function comparisonPeriod(period: Period, today: string): Period {
  const previous = previousPeriod(period)
  if (!containsToday(period, today)) return previous
  const end = addDays(previous.from, daysBetween(period.from, today))
  return { ...previous, to: end < previous.to ? end : previous.to }
}

/** Rótulo curto de um intervalo qualquer: "1–18 nov", "nov", "3º tri", "2025". */
export function formatComparison(base: Period, full: Period): string {
  const [y, m, d] = parts(base.from)
  const [, tm, td] = parts(base.to)
  if (base.to !== full.to) {
    return m === tm ? `${d}–${td} ${monthShort[m - 1]}` : `${d} ${monthShort[m - 1]} – ${td} ${monthShort[tm - 1]}`
  }
  switch (base.kind) {
    case 'month':
      return `${monthShort[m - 1]} ${y}`
    case 'quarter':
      return `${Math.ceil(m / 3)}º tri ${y}`
    case 'year':
      return String(y)
    case 'custom':
      return formatPeriod(base)
  }
}

export function formatPeriod(period: Period): string {
  const [y, m, d] = parts(period.from)
  switch (period.kind) {
    case 'month':
      return `${monthNames[m - 1]} de ${y}`
    case 'quarter':
      return `${Math.ceil(m / 3)}º trimestre de ${y}`
    case 'year':
      return String(y)
    case 'custom': {
      const [ty, tm, td] = parts(period.to)
      const start = y === ty ? `${d} ${monthShort[m - 1]}` : `${d} ${monthShort[m - 1]} ${y}`
      return `${start} – ${td} ${monthShort[tm - 1]} ${ty}`
    }
  }
}

/** Nome curto do mês para o eixo do gráfico: "2026-12-01" → "dez". */
export function shortMonth(iso: string): string {
  return monthShort[parts(iso)[1] - 1] ?? ''
}

/** "2026-12-01" → "dezembro de 2026" (tooltip e tabela do gráfico). */
export function longMonth(iso: string): string {
  const [y, m] = parts(iso)
  return `${monthNames[m - 1]} de ${y}`
}
