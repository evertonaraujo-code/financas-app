// Tipos gerados a partir do schema do Supabase (generate_typescript_types).
// Não edite à mão: gere de novo depois de cada migração.

type EntryType = Database['public']['Enums']['entry_type']
type AccountType = Database['public']['Enums']['account_type']
type Frequency = Database['public']['Enums']['recurrence_frequency']

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: '17.2'
  }
  public: {
    Tables: {
      accounts: {
        Row: {
          archived: boolean
          created_at: string
          id: string
          initial_balance_cents: number
          name: string
          type: AccountType
          user_id: string
        }
        Insert: {
          archived?: boolean
          created_at?: string
          id?: string
          initial_balance_cents?: number
          name: string
          type: AccountType
          user_id?: string
        }
        Update: {
          archived?: boolean
          created_at?: string
          id?: string
          initial_balance_cents?: number
          name?: string
          type?: AccountType
          user_id?: string
        }
        Relationships: []
      }
      budgets: {
        Row: {
          category_id: string
          created_at: string
          id: string
          kind: EntryType
          limit_cents: number
          month: string
          user_id: string
        }
        Insert: {
          category_id: string
          created_at?: string
          id?: string
          kind?: EntryType
          limit_cents: number
          month: string
          user_id?: string
        }
        Update: {
          category_id?: string
          created_at?: string
          id?: string
          kind?: EntryType
          limit_cents?: number
          month?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'budgets_category_id_user_id_kind_fkey'
            columns: ['category_id', 'user_id', 'kind']
            isOneToOne: false
            referencedRelation: 'categories'
            referencedColumns: ['id', 'user_id', 'kind']
          },
        ]
      }
      categories: {
        Row: {
          color: string
          created_at: string
          icon: string
          id: string
          kind: EntryType
          name: string
          user_id: string
        }
        Insert: {
          color?: string
          created_at?: string
          icon?: string
          id?: string
          kind: EntryType
          name: string
          user_id?: string
        }
        Update: {
          color?: string
          created_at?: string
          icon?: string
          id?: string
          kind?: EntryType
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      recurring_rules: {
        Row: {
          account_id: string
          amount_cents: number
          category_id: string
          created_at: string
          description: string
          end_on: string | null
          frequency: Frequency
          id: string
          next_run_on: string
          start_on: string
          type: EntryType
          user_id: string
        }
        Insert: {
          account_id: string
          amount_cents: number
          category_id: string
          created_at?: string
          description?: string
          end_on?: string | null
          frequency: Frequency
          id?: string
          next_run_on: string
          start_on: string
          type: EntryType
          user_id?: string
        }
        Update: {
          account_id?: string
          amount_cents?: number
          category_id?: string
          created_at?: string
          description?: string
          end_on?: string | null
          frequency?: Frequency
          id?: string
          next_run_on?: string
          start_on?: string
          type?: EntryType
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'recurring_rules_account_id_user_id_fkey'
            columns: ['account_id', 'user_id']
            isOneToOne: false
            referencedRelation: 'accounts'
            referencedColumns: ['id', 'user_id']
          },
          {
            foreignKeyName: 'recurring_rules_category_id_user_id_type_fkey'
            columns: ['category_id', 'user_id', 'type']
            isOneToOne: false
            referencedRelation: 'categories'
            referencedColumns: ['id', 'user_id', 'kind']
          },
        ]
      }
      transactions: {
        Row: {
          account_id: string
          amount_cents: number
          category_id: string
          created_at: string
          description: string
          id: string
          import_hash: string | null
          occurred_on: string
          recurring_rule_id: string | null
          tags: string[]
          type: EntryType
          user_id: string
        }
        Insert: {
          account_id: string
          amount_cents: number
          category_id: string
          created_at?: string
          description?: string
          id?: string
          import_hash?: string | null
          occurred_on: string
          recurring_rule_id?: string | null
          tags?: string[]
          type: EntryType
          user_id?: string
        }
        Update: {
          account_id?: string
          amount_cents?: number
          category_id?: string
          created_at?: string
          description?: string
          id?: string
          import_hash?: string | null
          occurred_on?: string
          recurring_rule_id?: string | null
          tags?: string[]
          type?: EntryType
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'transactions_account_id_user_id_fkey'
            columns: ['account_id', 'user_id']
            isOneToOne: false
            referencedRelation: 'accounts'
            referencedColumns: ['id', 'user_id']
          },
          {
            foreignKeyName: 'transactions_category_id_user_id_type_fkey'
            columns: ['category_id', 'user_id', 'type']
            isOneToOne: false
            referencedRelation: 'categories'
            referencedColumns: ['id', 'user_id', 'kind']
          },
          {
            foreignKeyName: 'transactions_recurring_rule_id_user_id_fkey'
            columns: ['recurring_rule_id', 'user_id']
            isOneToOne: false
            referencedRelation: 'recurring_rules'
            referencedColumns: ['id', 'user_id']
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      period_totals: {
        Args: { p_from: string; p_to: string }
        Returns: { income_cents: number; expense_cents: number }[]
      }
      monthly_totals: {
        Args: { p_today: string; p_months?: number }
        Returns: { month: string; income_cents: number; expense_cents: number }[]
      }
      account_balances: {
        Args: { p_today: string }
        Returns: { id: string; name: string; type: AccountType; balance_cents: number }[]
      }
      budget_progress: {
        Args: { p_month: string; p_today: string }
        Returns: {
          budget_id: string
          category_id: string
          category_name: string
          category_icon: string
          category_color: string
          limit_cents: number
          spent_cents: number
        }[]
      }
    }
    Enums: {
      account_type: 'checking' | 'savings' | 'credit_card' | 'cash' | 'investment'
      entry_type: 'income' | 'expense'
      recurrence_frequency: 'weekly' | 'monthly' | 'yearly'
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type PublicSchema = Database['public']

export type Tables<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Row']
export type TablesInsert<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Insert']
export type TablesUpdate<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Update']
export type Enums<T extends keyof PublicSchema['Enums']> = PublicSchema['Enums'][T]
