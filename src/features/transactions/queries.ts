import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Tables, TablesInsert } from '../../lib/database.types'
import { supabase } from '../../lib/supabase'

export const PAGE_SIZE = 20

export type Transaction = Tables<'transactions'> & {
  category: Pick<Tables<'categories'>, 'name' | 'color' | 'icon'> | null
  account: Pick<Tables<'accounts'>, 'name'> | null
}

export interface TransactionPage {
  rows: Transaction[]
  total: number
}

export function useTransactions(page: number) {
  return useQuery({
    queryKey: ['transactions', { page }],
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<TransactionPage> => {
      const from = page * PAGE_SIZE
      const { data, error, count } = await supabase
        .from('transactions')
        .select('*, category:categories!transactions_category_id_user_id_type_fkey(name, color, icon), account:accounts(name)', {
          count: 'exact',
        })
        .order('occurred_on', { ascending: false })
        .order('created_at', { ascending: false })
        .range(from, from + PAGE_SIZE - 1)
      if (error) throw error
      return { rows: data, total: count ?? 0 }
    },
  })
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
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['transactions'] }),
  })
}

export function useDeleteTransaction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('transactions').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['transactions'] }),
  })
}
