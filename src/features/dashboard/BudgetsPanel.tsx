import { CircleAlert, TriangleAlert } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { formatCents } from '../../lib/money'
import { formatPercent } from './format'
import { Panel, PanelError, Skeleton } from './Panel'
import type { BudgetProgress } from './queries'

/** A partir de quanto do limite gasto o orçamento entra em alerta. */
const WARNING_RATIO = 0.85

interface BudgetsPanelProps {
  monthLabel: string | null
  /** Quanto do mês já passou (0 a 1), ou null para meses encerrados. */
  monthElapsed: number | null
  data: BudgetProgress[] | undefined
  isPending: boolean
  error: unknown
  onRetry: () => void
  onPickMonth: () => void
}

type Status = 'over' | 'warning' | 'ok'

function statusOf(budget: BudgetProgress): Status {
  const ratio = budget.spent_cents / budget.limit_cents
  if (ratio > 1) return 'over'
  if (ratio >= WARNING_RATIO) return 'warning'
  return 'ok'
}

const barColor: Record<Status, string> = {
  over: 'bg-red-600',
  warning: 'bg-amber-500',
  ok: 'bg-emerald-600',
}

export function BudgetsPanel({ monthLabel, monthElapsed, data, isPending, error, onRetry, onPickMonth }: BudgetsPanelProps) {
  if (monthLabel === null) {
    return (
      <Panel title="Orçamentos">
        <div className="flex flex-col items-start gap-3 text-sm text-slate-600">
          <p>Orçamentos são mensais. Escolha um mês para ver quanto já foi gasto de cada limite.</p>
          <Button variant="secondary" onClick={onPickMonth}>
            Ver por mês
          </Button>
        </div>
      </Panel>
    )
  }

  const sorted = [...(data ?? [])].sort((a, b) => b.spent_cents / b.limit_cents - a.spent_cents / a.limit_cents)
  const overCount = sorted.filter((budget) => statusOf(budget) === 'over').length

  return (
    <Panel
      title="Orçamentos"
      meta={monthLabel}
      action={
        overCount > 0 ? (
          <p className="inline-flex items-center gap-1.5 text-sm font-medium text-red-700">
            <TriangleAlert aria-hidden className="size-4" />
            {overCount === 1 ? '1 acima do limite' : `${overCount} acima do limite`}
          </p>
        ) : undefined
      }
    >
      {error !== null ? (
        <PanelError error={error} onRetry={onRetry} />
      ) : isPending ? (
        <ul aria-label="Carregando orçamentos" className="space-y-5">
          {[0, 1, 2, 3].map((i) => (
            <li key={i} className="space-y-2">
              <div className="flex justify-between">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-4 w-36" />
              </div>
              <Skeleton className="h-2 w-full" />
            </li>
          ))}
        </ul>
      ) : sorted.length === 0 ? (
        <div className="text-sm text-slate-600">
          <p className="font-medium text-slate-800">Nenhum orçamento para {monthLabel}.</p>
          <p className="mt-1">Quando houver limites por categoria neste mês, o andamento de cada um aparece aqui.</p>
        </div>
      ) : (
        <>
          <ul className="space-y-5">
            {sorted.map((budget) => (
              <BudgetRow key={budget.budget_id} budget={budget} monthElapsed={monthElapsed} />
            ))}
          </ul>
          {monthElapsed !== null && (
            <p className="mt-5 flex items-center gap-2 text-xs text-slate-500">
              <span aria-hidden className="inline-block h-3 w-0.5 rounded-full bg-slate-500" />
              Quanto do mês já passou ({formatPercent(monthElapsed * 100)}). Barra antes da marca: gasto no ritmo.
            </p>
          )}
        </>
      )}
    </Panel>
  )
}

function BudgetRow({ budget, monthElapsed }: { budget: BudgetProgress; monthElapsed: number | null }) {
  const status = statusOf(budget)
  const ratio = budget.spent_cents / budget.limit_cents
  const remaining = budget.limit_cents - budget.spent_cents

  return (
    <li>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <p className="flex min-w-0 items-center gap-2 font-medium text-slate-900">
          <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: budget.category_color }} />
          <span className="truncate">{budget.category_name}</span>
        </p>
        <p className="text-sm text-slate-600 tabular-nums">
          <span className="font-medium text-slate-900">{formatCents(budget.spent_cents)}</span> de {formatCents(budget.limit_cents)}
        </p>
      </div>

      <div
        role="meter"
        aria-label={`${budget.category_name}: ${formatPercent(ratio * 100)} do limite`}
        aria-valuemin={0}
        aria-valuemax={budget.limit_cents}
        aria-valuenow={Math.min(budget.spent_cents, budget.limit_cents)}
        aria-valuetext={`${formatCents(budget.spent_cents)} de ${formatCents(budget.limit_cents)}`}
        className="relative mt-2 h-2 rounded-full bg-slate-100"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-300 ease-out ${barColor[status]}`}
          style={{ width: `${Math.min(ratio, 1) * 100}%` }}
        />
        {monthElapsed !== null && (
          <div
            aria-hidden
            className="absolute -top-1 h-4 w-0.5 -translate-x-1/2 rounded-full bg-slate-500 ring-2 ring-white"
            style={{ left: `${monthElapsed * 100}%` }}
          />
        )}
      </div>

      <p
        className={`mt-1.5 flex items-center gap-1 text-sm ${
          status === 'over' ? 'font-medium text-red-700' : status === 'warning' ? 'font-medium text-amber-700' : 'text-slate-600'
        }`}
      >
        {status === 'over' && <TriangleAlert aria-hidden className="size-4" />}
        {status === 'warning' && <CircleAlert aria-hidden className="size-4" />}
        {status === 'over'
          ? `Passou ${formatCents(-remaining)} do limite`
          : status === 'warning'
            ? `Perto do limite: restam ${formatCents(remaining)}`
            : `Restam ${formatCents(remaining)}`}
      </p>
    </li>
  )
}
