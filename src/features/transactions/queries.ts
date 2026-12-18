import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import type { Tables, TablesInsert } from '../../lib/database.types'
import { supabase } from '../../lib/supabase'
import { escapeLike, type TransactionFilters } from './filters'

export const PAGE_SIZE = 20

export type Transaction = Tables<'transactions'> & {
  category: Pick<Tables<'categories'>, 'name' | 'color' | 'icon'> | null
  account: Pick<Tables<'accounts'>, 'name'> | null
}

export interface TransactionPage {
  rows: Transaction[]
  total: number
}

export function useTransactions(page: number, filters: TransactionFilters) {
  return useQuery({
    queryKey: ['transactions', { page, filters }],
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<TransactionPage> => {
      let query = supabase
        .from('transactions')
        .select('*, category:categories!transactions_category_id_user_id_type_fkey(name, color, icon), account:accounts(name)', {
          count: 'exact',
        })

      // Cada filtro preenchido vira uma condição WHERE; todos usam colunas indexadas.
      if (filters.from !== null) query = query.gte('occurred_on', filters.from)
      if (filters.to !== null) query = query.lte('occurred_on', filters.to)
      if (filters.type !== null) query = query.eq('type', filters.type)
      if (filters.categoryId !== null) query = query.eq('category_id', filters.categoryId)
      if (filters.accountId !== null) query = query.eq('account_id', filters.accountId)
      if (filters.minCents !== null) query = query.gte('amount_cents', filters.minCents)
      if (filters.maxCents !== null) query = query.lte('amount_cents', filters.maxCents)
      if (filters.search !== '') query = query.ilike('description', `%${escapeLike(filters.search)}%`)

      const from = page * PAGE_SIZE
      const { data, error, count } = await query
        .order('occurred_on', { ascending: false })
        .order('created_at', { ascending: false })
        .range(from, from + PAGE_SIZE - 1)
      if (error) throw error
      return { rows: data, total: count ?? 0 }
    },
  })
}

/** Uma transação mudou: a lista e os números do dashboard precisam ser recarregados. */
function invalidateAfterChange(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: ['transactions'] }),
    queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
  ])
}

type TransactionValues = Omit<TablesInsert<'transactions'>, 'id' | 'user_id' | 'created_at'>

/** Cria (sem id) ou atualiza (com id) uma transação. */
export function useSaveTransaction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, values }: { id?: string | undefined; values: TransactionValues }) => {
      const query = id === undefined
        ? supabase.from('transactions').insert(values)
        : supabase.from('transactions').update(values).eq('id', id)
      const { error } = await query
      if (error) throw error
    },
    onSuccess: () => invalidateAfterChange(queryClient),
  })
}

export function useDeleteTransaction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('transactions').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => invalidateAfterChange(queryClient),
  })
}
