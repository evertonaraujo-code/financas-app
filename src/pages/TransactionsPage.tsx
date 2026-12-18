import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Button } from '../components/ui/Button'
import { Dialog } from '../components/ui/Dialog'
import { useAccounts, useCategories } from '../features/catalog/queries'
import {
  countActiveFilters,
  emptyFilters,
  filtersToParams,
  parseFilters,
  type TransactionFilters,
} from '../features/transactions/filters'
import { PAGE_SIZE, useDeleteTransaction, useTransactions, type Transaction } from '../features/transactions/queries'
import { TransactionFiltersBar } from '../features/transactions/TransactionFiltersBar'
import { TransactionForm } from '../features/transactions/TransactionForm'
import { formatDateBR } from '../lib/dates'
import { toUserMessage } from '../lib/errors'
import { formatCents } from '../lib/money'

type DialogState = { mode: 'closed' } | { mode: 'create' } | { mode: 'edit'; transaction: Transaction }

export function TransactionsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = useMemo(() => parseFilters(searchParams), [searchParams])
  const page = Math.max(0, (Number.parseInt(searchParams.get('pagina') ?? '1', 10) || 1) - 1)
  const [dialog, setDialog] = useState<DialogState>({ mode: 'closed' })
  const { data, isPending, isError, error, refetch, isPlaceholderData } = useTransactions(page, filters)

  // Mudar um filtro volta para a página 1; trocar de página mantém os filtros.
  const changeFilters = (next: TransactionFilters) => setSearchParams(filtersToParams(next), { replace: true })
  const setPage = (next: number) => {
    const params = filtersToParams(filters)
    if (next > 0) params.set('pagina', String(next + 1))
    setSearchParams(params)
  }
  const hasFilters = countActiveFilters(filters) > 0
  const clearFilters = () => changeFilters(emptyFilters)
  const remove = useDeleteTransaction()
  // Carrega contas e categorias já ao abrir a página, para o formulário abrir preenchido.
  useAccounts()
  useCategories()

  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / PAGE_SIZE))
  const close = () => setDialog({ mode: 'closed' })

  const handleDelete = (transaction: Transaction) => {
    const label = transaction.description || transaction.category?.name || 'esta transação'
    if (window.confirm(`Excluir "${label}" de ${formatCents(transaction.amount_cents)}? Isso não pode ser desfeito.`)) {
      remove.mutate(transaction.id)
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Transações</h1>
        <Button onClick={() => setDialog({ mode: 'create' })}>
          <Plus aria-hidden className="size-4" />
          Nova transação
        </Button>
      </div>

      <TransactionFiltersBar filters={filters} onChange={changeFilters} />

      {data !== undefined && (
        <p className="text-sm text-slate-500" aria-live="polite">
          {data.total === 1 ? '1 transação encontrada' : `${data.total} transações encontradas`}
        </p>
      )}

      {remove.isError && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {toUserMessage(remove.error)}
        </p>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {isPending ? (
          <ul aria-label="Carregando transações" className="divide-y divide-slate-100">
            {Array.from({ length: 6 }, (_, i) => (
              <li key={i} className="flex animate-pulse items-center gap-4 px-4 py-4">
                <div className="size-9 rounded-full bg-slate-200" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-1/3 rounded bg-slate-200" />
                  <div className="h-3 w-1/5 rounded bg-slate-100" />
                </div>
                <div className="h-4 w-20 rounded bg-slate-200" />
              </li>
            ))}
          </ul>
        ) : isError ? (
          <div className="space-y-3 p-8 text-center">
            <p className="text-slate-700">{toUserMessage(error)}</p>
            <Button variant="secondary" onClick={() => void refetch()}>
              Tentar novamente
            </Button>
          </div>
        ) : data.rows.length === 0 && hasFilters ? (
          <div className="space-y-3 p-10 text-center">
            <p className="font-medium text-slate-800">Nenhuma transação com esses filtros</p>
            <Button variant="secondary" onClick={clearFilters}>
              Limpar filtros
            </Button>
          </div>
        ) : data.rows.length === 0 ? (
          <div className="space-y-3 p-10 text-center">
            <p className="font-medium text-slate-800">Nenhuma transação ainda</p>
            <p className="text-sm text-slate-500">Registre sua primeira receita ou despesa para começar.</p>
            <Button onClick={() => setDialog({ mode: 'create' })}>
              <Plus aria-hidden className="size-4" />
              Nova transação
            </Button>
          </div>
        ) : (
          <ul className={`divide-y divide-slate-100 ${isPlaceholderData ? 'opacity-60' : ''}`}>
            {data.rows.map((transaction) => {
              const isIncome = transaction.type === 'income'
              return (
                <li key={transaction.id} className="flex items-center gap-3 px-4 py-3">
                  <span
                    aria-hidden
                    className="size-3 shrink-0 rounded-full"
                    style={{ backgroundColor: transaction.category?.color ?? '#64748b' }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-slate-900">
                      {transaction.description || transaction.category?.name}
                    </p>
                    <p className="truncate text-sm text-slate-500">
                      {formatDateBR(transaction.occurred_on)} · {transaction.category?.name} · {transaction.account?.name}
                      {transaction.tags.length > 0 && ` · ${transaction.tags.map((tag) => `#${tag}`).join(' ')}`}
                    </p>
                  </div>
                  <p className={`shrink-0 font-semibold tabular-nums ${isIncome ? 'text-emerald-700' : 'text-slate-900'}`}>
                    <span className="sr-only">{isIncome ? 'Receita' : 'Despesa'}: </span>
                    {isIncome ? '+' : '−'} {formatCents(transaction.amount_cents)}
                  </p>
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      onClick={() => setDialog({ mode: 'edit', transaction })}
                      aria-label={`Editar ${transaction.description || 'transação'}`}
                      className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-emerald-600"
                    >
                      <Pencil aria-hidden className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(transaction)}
                      aria-label={`Excluir ${transaction.description || 'transação'}`}
                      className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-emerald-600"
                    >
                      <Trash2 aria-hidden className="size-4" />
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {data !== undefined && data.total > PAGE_SIZE && (
        <nav aria-label="Paginação" className="flex items-center justify-center gap-3">
          <Button variant="secondary" disabled={page === 0} onClick={() => setPage(page - 1)}>
            <ChevronLeft aria-hidden className="size-4" />
            Anterior
          </Button>
          <span className="text-sm text-slate-600">
            Página {page + 1} de {totalPages}
          </span>
          <Button variant="secondary" disabled={page + 1 >= totalPages} onClick={() => setPage(page + 1)}>
            Próxima
            <ChevronRight aria-hidden className="size-4" />
          </Button>
        </nav>
      )}

      <Dialog
        open={dialog.mode !== 'closed'}
        title={dialog.mode === 'edit' ? 'Editar transação' : 'Nova transação'}
        onClose={close}
      >
        <TransactionForm
          key={dialog.mode === 'edit' ? dialog.transaction.id : 'new'}
          transaction={dialog.mode === 'edit' ? dialog.transaction : undefined}
          onDone={close}
        />
      </Dialog>
    </section>
  )
}
