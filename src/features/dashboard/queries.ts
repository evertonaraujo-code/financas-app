import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { Database } from '../../lib/database.types'
import { supabase } from '../../lib/supabase'
import type { Transaction } from '../transactions/queries'
import type { Period } from './period'

type Fn<T extends keyof Database['public']['Functions']> = Database['public']['Functions'][T]['Returns'][number]

export type PeriodTotals = Fn<'period_totals'>
export type MonthTotals = Fn<'monthly_totals'>
export type AccountBalance = Fn<'account_balances'>
export type BudgetProgress = Fn<'budget_progress'>

/**
 * Todas as chaves do dashboard começam com "dashboard": salvar ou excluir uma
 * transação invalida esse prefixo e os números se atualizam sozinhos.
 */
export const dashboardKey = ['dashboard'] as const

async function fetchTotals(range: Pick<Period, 'from' | 'to'>): Promise<PeriodTotals> {
  const { data, error } = await supabase.rpc('period_totals', { p_from: range.from, p_to: range.to })
  if (error) throw error
  return data[0] ?? { income_cents: 0, expense_cents: 0 }
}

/** Totais do período e da base de comparação, numa consulta só para a tela. */
export function usePeriodSummary(current: Period, base: Period) {
  return useQuery({
    queryKey: [...dashboardKey, 'summary', current.from, current.to, base.from, base.to],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const [now, before] = await Promise.all([fetchTotals(current), fetchTotals(base)])
      return { current: now, base: before }
    },
  })
}

export function useMonthlyTotals(today: string) {
  return useQuery({
    queryKey: [...dashboardKey, 'monthly', today],
    queryFn: async (): Promise<MonthTotals[]> => {
      const { data, error } = await supabase.rpc('monthly_totals', { p_today: today, p_months: 12 })
      if (error) throw error
      return data
    },
  })
}

export function useAccountBalances(today: string) {
  return useQuery({
    queryKey: [...dashboardKey, 'balances', today],
    queryFn: async (): Promise<AccountBalance[]> => {
      const { data, error } = await supabase.rpc('account_balances', { p_today: today })
      if (error) throw error
      return data
    },
  })
}

export function useBudgetProgress(month: string, today: string, enabled: boolean) {
  return useQuery({
    queryKey: [...dashboardKey, 'budgets', month, today],
    enabled,
    queryFn: async (): Promise<BudgetProgress[]> => {
      const { data, error } = await supabase.rpc('budget_progress', { p_month: month, p_today: today })
      if (error) throw error
      return data
    },
  })
}

export function useRecentTransactions(today: string, limit = 6) {
  return useQuery({
    queryKey: [...dashboardKey, 'recent', today, limit],
    queryFn: async (): Promise<Transaction[]> => {
      const { data, error } = await supabase
        .from('transactions')
        .select('*, category:categories!transactions_category_id_user_id_type_fkey(name, color, icon), account:accounts(name)')
        .lte('occurred_on', today)
        .order('occurred_on', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(limit)
      if (error) throw error
      return data
    },
  })
}
