import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Button } from '../components/ui/Button'
import { Dialog } from '../components/ui/Dialog'
import { AccountsPanel } from '../features/dashboard/AccountsPanel'
import { BudgetsPanel } from '../features/dashboard/BudgetsPanel'
import { MonthlyChart } from '../features/dashboard/MonthlyChart'
import { Panel, PanelError } from '../features/dashboard/Panel'
import {
  comparisonPeriod,
  containsToday,
  currentPeriod,
  elapsed,
  formatComparison,
  formatPeriod,
  isSingleMonth,
  parsePeriod,
  periodToParams,
  previousPeriod,
  type Period,
} from '../features/dashboard/period'
import { PeriodPicker } from '../features/dashboard/PeriodPicker'
import {
  useAccountBalances,
  useBudgetProgress,
  useMonthlyTotals,
  usePeriodSummary,
  useRecentTransactions,
} from '../features/dashboard/queries'
import { RecentTransactions } from '../features/dashboard/RecentTransactions'
import { SummaryStatement, SummaryStatementSkeleton } from '../features/dashboard/SummaryStatement'
import { useAccounts, useCategories } from '../features/catalog/queries'
import { TransactionForm } from '../features/transactions/TransactionForm'
import { todayISO } from '../lib/dates'

export function DashboardPage() {
  const today = useMemo(() => todayISO(), [])
  const [searchParams, setSearchParams] = useSearchParams()
  const period = useMemo(() => parsePeriod(searchParams, today), [searchParams, today])
  const [creating, setCreating] = useState(false)

  const changePeriod = (next: Period) => setSearchParams(periodToParams(next), { replace: true })

  const inProgress = containsToday(period, today)
  const counted = elapsed(period, today)
  const base = comparisonPeriod(period, today)
  const singleMonth = isSingleMonth(period)

  const summary = usePeriodSummary(counted, base)
  const monthly = useMonthlyTotals(today)
  const balances = useAccountBalances(today)
  const budgets = useBudgetProgress(period.from, today, singleMonth)
  const recent = useRecentTransactions(today)
  // Carrega contas e categorias já ao abrir, para o formulário abrir preenchido.
  useAccounts()
  useCategories()

  // Conta nova, sem nenhuma transação: ensina o próximo passo em vez de mostrar zeros.
  const isEmpty = recent.data !== undefined && recent.data.length === 0 && monthly.data?.every((m) => m.income_cents === 0 && m.expense_cents === 0)

  // Fração do mês já passada, para a marca de ritmo nos orçamentos.
  const monthElapsed = singleMonth && inProgress ? (Number(today.slice(8, 10))) / Number(period.to.slice(8, 10)) : null

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-3">
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <PeriodPicker period={period} today={today} onChange={changePeriod} />
        </div>
        <Button onClick={() => setCreating(true)}>
          <Plus aria-hidden className="size-4" />
          Nova transação
        </Button>
      </div>

      {isEmpty === true ? (
        <Panel title="Seu painel começa com a primeira transação">
          <div className="flex flex-col items-start gap-4 text-slate-600">
            <p className="max-w-prose">
              Registre uma receita ou despesa e este painel passa a mostrar o resultado do mês, a sua taxa de poupança, o
              andamento dos orçamentos e a evolução dos últimos 12 meses.
            </p>
            <Button onClick={() => setCreating(true)}>
              <Plus aria-hidden className="size-4" />
              Lançar primeira transação
            </Button>
          </div>
        </Panel>
      ) : (
        <>
          <Panel
            title="Resultado do período"
            meta={
              <span className="first-letter:uppercase">
                {formatPeriod(period)}
                {inProgress && ' · até hoje'}
              </span>
            }
          >
            {summary.isError ? (
              <PanelError error={summary.error} onRetry={() => void summary.refetch()} />
            ) : summary.data === undefined ? (
              <SummaryStatementSkeleton />
            ) : (
              <SummaryStatement
                current={summary.data.current}
                base={summary.data.base}
                baseLabel={formatComparison(base, previousPeriod(period))}
                inProgress={inProgress}
                stale={summary.isPlaceholderData}
              />
            )}
          </Panel>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="min-w-0 space-y-6 lg:col-span-2">
              <BudgetsPanel
                monthLabel={singleMonth ? formatPeriod(period) : null}
                monthElapsed={monthElapsed}
                data={budgets.data}
                isPending={budgets.isPending}
                error={budgets.error}
                onRetry={() => void budgets.refetch()}
                onPickMonth={() => changePeriod(currentPeriod(inProgress ? today : period.to))}
              />
              <MonthlyChart
                data={monthly.data}
                isPending={monthly.isPending}
                error={monthly.error}
                onRetry={() => void monthly.refetch()}
                today={today}
              />
            </div>
            <div className="min-w-0 space-y-6">
              <AccountsPanel
                data={balances.data}
                isPending={balances.isPending}
                error={balances.error}
                onRetry={() => void balances.refetch()}
              />
              <RecentTransactions
                data={recent.data}
                isPending={recent.isPending}
                error={recent.error}
                onRetry={() => void recent.refetch()}
              />
            </div>
          </div>
        </>
      )}

      <Dialog open={creating} title="Nova transação" onClose={() => setCreating(false)}>
        <TransactionForm onDone={() => setCreating(false)} />
      </Dialog>
    </div>
  )
}
