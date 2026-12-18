import { Banknote, CreditCard, Landmark, PiggyBank, TrendingUp, type LucideIcon } from 'lucide-react'
import type { Enums } from '../../lib/database.types'
import { formatCents } from '../../lib/money'
import { Panel, PanelError, Skeleton } from './Panel'
import type { AccountBalance } from './queries'

const accountTypes: Record<Enums<'account_type'>, { label: string; icon: LucideIcon }> = {
  checking: { label: 'Conta corrente', icon: Landmark },
  savings: { label: 'Poupança', icon: PiggyBank },
  credit_card: { label: 'Cartão de crédito', icon: CreditCard },
  cash: { label: 'Dinheiro', icon: Banknote },
  investment: { label: 'Investimento', icon: TrendingUp },
}

interface AccountsPanelProps {
  data: AccountBalance[] | undefined
  isPending: boolean
  error: unknown
  onRetry: () => void
}

/** Saldo de hoje em cada conta. Não depende do período escolhido. */
export function AccountsPanel({ data, isPending, error, onRetry }: AccountsPanelProps) {
  const total = (data ?? []).reduce((sum, account) => sum + account.balance_cents, 0)

  return (
    <Panel title="Saldo por conta" meta="hoje">
      {error !== null ? (
        <PanelError error={error} onRetry={onRetry} />
      ) : isPending || data === undefined ? (
        <ul aria-label="Carregando contas" className="space-y-4">
          {[0, 1, 2].map((i) => (
            <li key={i} className="flex items-center gap-3">
              <Skeleton className="size-9 rounded-lg" />
              <Skeleton className="h-4 flex-1" />
              <Skeleton className="h-4 w-20" />
            </li>
          ))}
        </ul>
      ) : data.length === 0 ? (
        <p className="text-sm text-slate-600">Nenhuma conta ativa.</p>
      ) : (
        <>
          <ul className="divide-y divide-slate-100">
            {data.map((account) => (
              <AccountRow key={account.id} account={account} />
            ))}
          </ul>
          <div className="mt-2 flex items-baseline justify-between border-t border-slate-200 pt-3">
            <p className="text-sm text-slate-600">
              Saldo total
              <span className="block text-xs text-slate-500">contas menos faturas</span>
            </p>
            <p className={`text-lg font-semibold tabular-nums ${total < 0 ? 'text-red-700' : 'text-slate-900'}`}>
              {total < 0 && '−'}
              {formatCents(Math.abs(total))}
            </p>
          </div>
        </>
      )}
    </Panel>
  )
}

function AccountRow({ account }: { account: AccountBalance }) {
  const { label, icon: Icon } = accountTypes[account.type]
  const isCard = account.type === 'credit_card'
  const negative = account.balance_cents < 0

  // No cartão, saldo negativo é a fatura em aberto: leva o sinal (para a coluna
  // bater com o total), mas em tinta neutra, porque fatura não é erro.
  let caption = label
  if (isCard) caption = negative ? 'Fatura em aberto' : 'Sem fatura em aberto'

  return (
    <li className="flex items-center gap-3 py-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
        <Icon aria-hidden className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-medium break-words text-slate-900">{account.name}</p>
        <p className="truncate text-sm text-slate-500">{caption}</p>
      </div>
      <p className={`shrink-0 font-semibold tabular-nums ${negative && !isCard ? 'text-red-700' : 'text-slate-900'}`}>
        {negative && <span className="sr-only">{isCard ? 'a pagar ' : 'negativo '}</span>}
        {negative && '− '}
        {formatCents(Math.abs(account.balance_cents))}
      </p>
    </li>
  )
}
