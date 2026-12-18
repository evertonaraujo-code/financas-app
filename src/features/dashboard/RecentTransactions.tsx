import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { formatDateBR } from '../../lib/dates'
import { formatCents } from '../../lib/money'
import type { Transaction } from '../transactions/queries'
import { Panel, PanelError, Skeleton } from './Panel'

interface RecentTransactionsProps {
  data: Transaction[] | undefined
  isPending: boolean
  error: unknown
  onRetry: () => void
}

export function RecentTransactions({ data, isPending, error, onRetry }: RecentTransactionsProps) {
  return (
    <Panel
      title="Últimas transações"
      action={
        <Link
          to="/transacoes"
          className="inline-flex items-center gap-1 rounded text-sm font-medium text-emerald-700 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
        >
          Ver todas
          <ArrowRight aria-hidden className="size-4" />
        </Link>
      }
    >
      {error !== null ? (
        <PanelError error={error} onRetry={onRetry} />
      ) : isPending || data === undefined ? (
        <ul aria-label="Carregando transações" className="space-y-4">
          {[0, 1, 2, 3, 4].map((i) => (
            <li key={i} className="flex items-center gap-3">
              <Skeleton className="size-2.5 rounded-full" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/3" />
              </div>
              <Skeleton className="h-4 w-16" />
            </li>
          ))}
        </ul>
      ) : data.length === 0 ? (
        <p className="text-sm text-slate-600">Nenhuma transação ainda.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {data.map((transaction) => {
            const isIncome = transaction.type === 'income'
            return (
              <li key={transaction.id} className="flex items-center gap-3 py-2.5">
                <span
                  aria-hidden
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: transaction.category?.color ?? '#64748b' }}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900">
                    {transaction.description || transaction.category?.name}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {formatDateBR(transaction.occurred_on)} · {transaction.category?.name}
                  </p>
                </div>
                <p className={`shrink-0 text-sm font-semibold tabular-nums ${isIncome ? 'text-emerald-700' : 'text-slate-900'}`}>
                  <span className="sr-only">{isIncome ? 'Receita' : 'Despesa'}: </span>
                  {isIncome ? '+' : '−'} {formatCents(transaction.amount_cents)}
                </p>
              </li>
            )
          })}
        </ul>
      )}
    </Panel>
  )
}
