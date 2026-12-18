import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { classify, containsToday, currentPeriod, formatPeriod, shiftPeriod, type Period, type PeriodKind } from './period'

const kinds: { kind: PeriodKind; label: string }[] = [
  { kind: 'month', label: 'Mês' },
  { kind: 'quarter', label: 'Trimestre' },
  { kind: 'year', label: 'Ano' },
  { kind: 'custom', label: 'Personalizado' },
]

interface PeriodPickerProps {
  period: Period
  today: string
  onChange: (period: Period) => void
}

/**
 * Escolha do período: tipo (mês, trimestre, ano, personalizado) e setas para
 * andar no tempo. O intervalo personalizado abre no próprio lugar, sem modal.
 */
export function PeriodPicker({ period, today, onChange }: PeriodPickerProps) {
  const [editingCustom, setEditingCustom] = useState(false)
  const showCustom = editingCustom || period.kind === 'custom'
  const next = shiftPeriod(period, 1)
  const isCurrent = containsToday(period, today)

  const pickKind = (kind: PeriodKind) => {
    if (kind === 'custom') {
      setEditingCustom(true)
      return
    }
    setEditingCustom(false)
    // Ao trocar de mês para trimestre, fica no trimestre do período que já estava aberto.
    onChange(currentPeriod(isCurrent ? today : period.from, kind))
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div
          role="group"
          aria-label="Tipo de período"
          className="flex max-w-full overflow-x-auto rounded-xl border border-slate-200 bg-white p-1"
        >
          {kinds.map(({ kind, label }) => {
            const active = showCustom ? kind === 'custom' : kind === period.kind
            return (
              <button
                key={kind}
                type="button"
                aria-pressed={active}
                onClick={() => pickKind(kind)}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                  active ? 'bg-emerald-50 text-emerald-800' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            )
          })}
        </div>

        {!showCustom && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onChange(shiftPeriod(period, -1))}
              aria-label="Período anterior"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-emerald-600"
            >
              <ChevronLeft aria-hidden className="size-4" />
            </button>
            <p aria-live="polite" className="min-w-36 text-center text-sm font-medium text-slate-900 first-letter:uppercase">
              {formatPeriod(period)}
            </p>
            <button
              type="button"
              onClick={() => onChange(next)}
              disabled={next.from > today}
              aria-label="Próximo período"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-emerald-600 disabled:cursor-not-allowed disabled:text-slate-300 disabled:hover:bg-transparent"
            >
              <ChevronRight aria-hidden className="size-4" />
            </button>
            {!isCurrent && period.kind !== 'custom' && (
              <Button variant="ghost" className="px-3 py-1.5" onClick={() => onChange(currentPeriod(today, period.kind === 'custom' ? 'month' : period.kind))}>
                Voltar para hoje
              </Button>
            )}
          </div>
        )}
      </div>

      {showCustom && (
        <CustomRange
          key={`${period.from}-${period.to}`}
          period={period}
          today={today}
          onApply={(range) => {
            setEditingCustom(false)
            onChange(range)
          }}
          onCancel={period.kind === 'custom' ? undefined : () => setEditingCustom(false)}
        />
      )}
    </div>
  )
}

interface CustomRangeProps {
  period: Period
  today: string
  onApply: (period: Period) => void
  onCancel: (() => void) | undefined
}

function CustomRange({ period, today, onApply, onCancel }: CustomRangeProps) {
  const [from, setFrom] = useState(period.from)
  const [to, setTo] = useState(period.to)
  const invalid = from === '' || to === '' || from > to

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!invalid) onApply(classify(from, to))
  }

  return (
    <form onSubmit={submit} className="flex flex-wrap items-end gap-3" aria-label="Intervalo personalizado">
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
        De
        <input
          type="date"
          value={from}
          max={today}
          onChange={(event) => setFrom(event.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums outline-none focus:ring-2 focus:ring-emerald-600"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
        Até
        <input
          type="date"
          value={to}
          min={from}
          onChange={(event) => setTo(event.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums outline-none focus:ring-2 focus:ring-emerald-600"
        />
      </label>
      <Button type="submit" variant="secondary" disabled={invalid}>
        Aplicar
      </Button>
      {onCancel !== undefined && (
        <Button variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
      )}
      {from !== '' && to !== '' && from > to && (
        <p role="alert" className="w-full text-sm text-red-700">
          A data inicial precisa ser antes da final.
        </p>
      )}
    </form>
  )
}
