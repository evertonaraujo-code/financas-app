import { Search, SlidersHorizontal, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Field } from '../../components/ui/Field'
import { SelectField } from '../../components/ui/SelectField'
import { centsToInput, parseMoneyInput } from '../../lib/money'
import { useDebouncedValue } from '../../lib/useDebouncedValue'
import { useAccounts, useCategories } from '../catalog/queries'
import { countActiveFilters, emptyFilters, type TransactionFilters } from './filters'

interface Props {
  filters: TransactionFilters
  onChange: (filters: TransactionFilters) => void
}

const moneyText = (cents: number | null) => (cents === null ? '' : centsToInput(cents))

export function TransactionFiltersBar({ filters, onChange }: Props) {
  const accounts = useAccounts()
  const categories = useCategories()
  const [expanded, setExpanded] = useState(countActiveFilters({ ...filters, search: '' }) > 0)

  // Texto e valores ficam num rascunho local e só viram filtro depois de uma pausa na digitação.
  const [searchDraft, setSearchDraft] = useState(filters.search)
  const [minDraft, setMinDraft] = useState(moneyText(filters.minCents))
  const [maxDraft, setMaxDraft] = useState(moneyText(filters.maxCents))
  const debouncedSearch = useDebouncedValue(searchDraft.trim())
  const debouncedMin = useDebouncedValue(minDraft)
  const debouncedMax = useDebouncedValue(maxDraft)

  useEffect(() => {
    const minCents = parseMoneyInput(debouncedMin)
    const maxCents = parseMoneyInput(debouncedMax)
    if (debouncedSearch !== filters.search || minCents !== filters.minCents || maxCents !== filters.maxCents) {
      onChange({ ...filters, search: debouncedSearch, minCents, maxCents })
    }
    // Só reage ao fim da digitação; `filters` e `onChange` mudam a cada render da página.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, debouncedMin, debouncedMax])

  // Se os filtros mudaram por fora (botão "Limpar filtros", voltar no navegador),
  // os campos digitados passam a mostrar o valor da URL. Durante a digitação isso
  // não dispara, porque aí o filtro é sempre igual ao último valor estabilizado.
  // (Ajuste de estado durante a renderização, padrão recomendado pelo React em vez de useEffect.)
  const [previousFilters, setPreviousFilters] = useState(filters)
  if (previousFilters !== filters) {
    setPreviousFilters(filters)
    if (filters.search !== debouncedSearch) setSearchDraft(filters.search)
    if (filters.minCents !== parseMoneyInput(debouncedMin)) setMinDraft(moneyText(filters.minCents))
    if (filters.maxCents !== parseMoneyInput(debouncedMax)) setMaxDraft(moneyText(filters.maxCents))
  }

  const set = <K extends keyof TransactionFilters>(key: K, value: TransactionFilters[K]) =>
    onChange({ ...filters, [key]: value })

  const clear = () => {
    setSearchDraft('')
    setMinDraft('')
    setMaxDraft('')
    onChange(emptyFilters)
  }

  const active = countActiveFilters(filters)
  const visibleCategories = (categories.data ?? []).filter((c) => filters.type === null || c.kind === filters.type)
  const invalidMin = minDraft.trim() !== '' && parseMoneyInput(minDraft) === null
  const invalidMax = maxDraft.trim() !== '' && parseMoneyInput(maxDraft) === null

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-48 flex-1">
          <Search aria-hidden className="pointer-events-none absolute top-2.5 left-3 size-4 text-slate-400" />
          <label htmlFor="busca" className="sr-only">
            Buscar na descrição
          </label>
          <input
            id="busca"
            type="search"
            value={searchDraft}
            onChange={(event) => setSearchDraft(event.target.value)}
            placeholder="Buscar na descrição…"
            maxLength={100}
            className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>
        <Button variant="secondary" aria-expanded={expanded} aria-controls="filtros-avancados" onClick={() => setExpanded((v) => !v)}>
          <SlidersHorizontal aria-hidden className="size-4" />
          Filtros
          {active > 0 && (
            <span className="rounded-full bg-emerald-600 px-2 text-xs text-white">
              {active}
              <span className="sr-only"> ativos</span>
            </span>
          )}
        </Button>
        {active > 0 && (
          <Button variant="ghost" onClick={clear}>
            <X aria-hidden className="size-4" />
            Limpar
          </Button>
        )}
      </div>

      {expanded && (
        <div id="filtros-avancados" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="De" type="date" value={filters.from ?? ''} onChange={(e) => set('from', e.target.value || null)} />
          <Field label="Até" type="date" value={filters.to ?? ''} onChange={(e) => set('to', e.target.value || null)} />
          <Field
            label="Valor mínimo (R$)"
            inputMode="decimal"
            placeholder="0,00"
            value={minDraft}
            onChange={(e) => setMinDraft(e.target.value)}
            error={invalidMin ? 'Valor inválido' : undefined}
          />
          <Field
            label="Valor máximo (R$)"
            inputMode="decimal"
            placeholder="0,00"
            value={maxDraft}
            onChange={(e) => setMaxDraft(e.target.value)}
            error={invalidMax ? 'Valor inválido' : undefined}
          />
          <SelectField
            label="Tipo"
            value={filters.type ?? ''}
            onChange={(e) => {
              const type = e.target.value === 'income' || e.target.value === 'expense' ? e.target.value : null
              onChange({ ...filters, type, categoryId: null })
            }}
          >
            <option value="">Todos</option>
            <option value="income">Receitas</option>
            <option value="expense">Despesas</option>
          </SelectField>
          <SelectField label="Categoria" value={filters.categoryId ?? ''} onChange={(e) => set('categoryId', e.target.value || null)}>
            <option value="">Todas</option>
            {visibleCategories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </SelectField>
          <SelectField label="Conta" value={filters.accountId ?? ''} onChange={(e) => set('accountId', e.target.value || null)}>
            <option value="">Todas</option>
            {(accounts.data ?? []).map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </SelectField>
        </div>
      )}
    </div>
  )
}
