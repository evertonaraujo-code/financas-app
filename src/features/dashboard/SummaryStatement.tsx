import { ArrowDownRight, ArrowUpRight, Equal, Minus } from 'lucide-react'
import { percentChange } from '../../finance/percentChange'
import { savingsRate } from '../../finance/savingsRate'
import { formatCents } from '../../lib/money'
import { formatPercent } from './format'
import { Skeleton } from './Panel'
import type { PeriodTotals } from './queries'

interface SummaryStatementProps {
  current: PeriodTotals
  base: PeriodTotals
  /** "1–18 nov", "out 2026"... */
  baseLabel: string
  /** O período ainda está em andamento (os números vão até hoje). */
  inProgress: boolean
  /** Dados antigos na tela enquanto os do novo período chegam. */
  stale: boolean
}

/**
 * A resposta para "como está meu mês?": receitas − despesas = resultado,
 * escrita como uma conta, com a variação de cada parte e a taxa de poupança.
 */
export function SummaryStatement({ current, base, baseLabel, inProgress, stale }: SummaryStatementProps) {
  const result = current.income_cents - current.expense_cents
  const baseResult = base.income_cents - base.expense_cents
  const rate = savingsRate(current.income_cents, current.expense_cents)

  return (
    <div className={`transition-opacity duration-200 ${stale ? 'opacity-60' : ''}`} aria-busy={stale}>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-[1fr_auto_1fr_auto_1.2fr] sm:items-start">
        <Figure
          label="Receitas"
          cents={current.income_cents}
          change={percentChange(current.income_cents, base.income_cents)}
          higherIsGood
        />
        <Operator icon="minus" />
        <Figure
          label="Despesas"
          cents={current.expense_cents}
          change={percentChange(current.expense_cents, base.expense_cents)}
          higherIsGood={false}
        />
        <Operator icon="equal" />
        <Figure
          label="Resultado"
          cents={result}
          change={percentChange(result, baseResult)}
          higherIsGood
          emphasis
        />
      </dl>

      <div className="mt-5 flex flex-col gap-1 border-t border-slate-100 pt-4 text-sm sm:flex-row sm:items-baseline sm:justify-between">
        <p className="font-medium text-slate-800">{savingsSentence(rate)}</p>
        <p className="text-slate-500">
          Variação em relação a {baseLabel}
          {inProgress && ', no mesmo número de dias'}
        </p>
      </div>
    </div>
  )
}

function savingsSentence(rate: number | null): string {
  if (rate === null) return 'Sem receitas no período, então não há taxa de poupança.'
  if (rate >= 0) return `Você guardou ${formatPercent(rate)} do que ganhou.`
  return `Você gastou ${formatPercent(rate)} a mais do que ganhou.`
}

function Operator({ icon }: { icon: 'minus' | 'equal' }) {
  const Icon = icon === 'minus' ? Minus : Equal
  return (
    <div aria-hidden className="hidden pt-8 text-slate-300 sm:block">
      <Icon className="size-5" strokeWidth={2.5} />
    </div>
  )
}

interface FigureProps {
  label: string
  cents: number
  change: number | null
  higherIsGood: boolean
  emphasis?: boolean
}

function Figure({ label, cents, change, higherIsGood, emphasis = false }: FigureProps) {
  const negative = cents < 0
  const tone = emphasis ? (negative ? 'text-red-700' : 'text-emerald-700') : 'text-slate-900'

  return (
    <div className={emphasis ? 'col-span-2 border-t border-slate-100 pt-4 sm:col-span-1 sm:border-0 sm:pt-0' : ''}>
      <dt className="text-sm text-slate-600">{label}</dt>
      <dd className={`mt-1 font-semibold tracking-tight tabular-nums ${tone} ${emphasis ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-3xl'}`}>
        {negative && <span className="sr-only">negativo </span>}
        {negative ? '−' : ''}
        {formatCents(Math.abs(cents))}
      </dd>
      <dd className="mt-1">
        <Change value={change} higherIsGood={higherIsGood} />
      </dd>
    </div>
  )
}

function Change({ value, higherIsGood }: { value: number | null; higherIsGood: boolean }) {
  if (value === null) {
    return (
      <span className="text-sm text-slate-500">
        <span aria-hidden>—</span>
        <span className="sr-only">sem base de comparação</span>
      </span>
    )
  }
  if (value === 0) return <span className="text-sm text-slate-500">sem variação</span>

  const up = value > 0
  const good = up === higherIsGood
  const Icon = up ? ArrowUpRight : ArrowDownRight
  return (
    <span className={`inline-flex items-center gap-0.5 text-sm font-medium tabular-nums ${good ? 'text-emerald-700' : 'text-red-700'}`}>
      <Icon aria-hidden className="size-4" />
      <span className="sr-only">{up ? 'aumento de' : 'queda de'} </span>
      {formatPercent(value)}
    </span>
  )
}

export function SummaryStatementSkeleton() {
  return (
    <div aria-label="Carregando resumo do período" role="status">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-9 w-36" />
            <Skeleton className="h-4 w-14" />
          </div>
        ))}
      </div>
      <Skeleton className="mt-6 h-4 w-64" />
    </div>
  )
}
