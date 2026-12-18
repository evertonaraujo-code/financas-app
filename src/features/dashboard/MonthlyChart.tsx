import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { formatCents } from '../../lib/money'
import { formatCompactCents, niceScale } from './format'
import { Panel, PanelError, Skeleton } from './Panel'
import { longMonth, shortMonth } from './period'
import type { MonthTotals } from './queries'

/** Cores validadas para daltonismo (ΔE 9,4 no pior caso) e contraste ≥ 3:1 no branco. */
const INCOME = '#059669'
const EXPENSE = '#c2410c'

const HEIGHT = 240
const MARGIN = { top: 12, right: 8, bottom: 28, left: 64 }
const BAR_MAX = 18
const BAR_GAP = 2
/** Abaixo desta largura, mostra só os últimos 6 meses para as barras continuarem legíveis. */
const NARROW = 520
/**
 * O mês em andamento ainda não é um mês completo: preenchimento suave com
 * contorno na cor cheia (o contorno mantém o contraste ≥ 3:1 com o fundo).
 */
const PARTIAL_FILL_OPACITY = 0.2
const PARTIAL_STROKE = 1.5

interface MonthlyChartProps {
  data: MonthTotals[] | undefined
  isPending: boolean
  error: unknown
  onRetry: () => void
  today: string
}

export function MonthlyChart({ data, isPending, error, onRetry, today }: MonthlyChartProps) {
  const [asTable, setAsTable] = useState(false)
  const [width, ref] = useElementWidth<HTMLDivElement>()
  const months = data === undefined ? [] : width > 0 && width < NARROW ? data.slice(-6) : data
  const ready = error === null && !isPending && data !== undefined
  // O subtítulo descreve o que está na tela: a tabela sempre mostra os 12 meses.
  const shown = asTable ? (data?.length ?? 12) : months.length || 12

  return (
    <Panel
      title="Receitas e despesas"
      meta={`últimos ${shown} meses`}
      action={
        ready && <button
          type="button"
          onClick={() => setAsTable((value) => !value)}
          className="rounded text-sm font-medium text-emerald-700 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
        >
          {asTable ? 'Ver gráfico' : 'Ver tabela'}
        </button>
      }
    >
      <div ref={ref} className="min-w-0 overflow-hidden">
        {error !== null ? (
          <PanelError error={error} onRetry={onRetry} />
        ) : isPending || data === undefined ? (
          <div role="status" aria-label="Carregando gráfico">
            <Skeleton className="h-60 w-full" />
          </div>
        ) : asTable ? (
          <MonthlyTable months={data} today={today} />
        ) : (
          <>
            <Legend />
            {width > 0 && <Chart months={months} width={width} today={today} />}
          </>
        )}
      </div>
    </Panel>
  )
}

function Legend() {
  return (
    <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
      <li className="flex items-center gap-1.5">
        <span aria-hidden className="size-2.5 rounded-sm" style={{ backgroundColor: INCOME }} />
        Receitas
      </li>
      <li className="flex items-center gap-1.5">
        <span aria-hidden className="size-2.5 rounded-sm" style={{ backgroundColor: EXPENSE }} />
        Despesas
      </li>
      <li className="flex items-center gap-1.5 text-slate-500">
        <span aria-hidden className="flex gap-px">
          <span className="size-2.5 rounded-sm border-[1.5px]" style={{ borderColor: INCOME, backgroundColor: `${INCOME}33` }} />
          <span className="size-2.5 rounded-sm border-[1.5px]" style={{ borderColor: EXPENSE, backgroundColor: `${EXPENSE}33` }} />
        </span>
        Mês atual, até hoje
      </li>
    </ul>
  )
}

function partialStyle(color: string) {
  return { fillOpacity: PARTIAL_FILL_OPACITY, stroke: color, strokeWidth: PARTIAL_STROKE, strokeLinejoin: 'round' as const }
}

/** Coluna com topo arredondado (4px) e base reta, crescendo a partir do eixo. */
function columnPath(x: number, y: number, w: number, h: number): string {
  if (h <= 0) return ''
  const r = Math.min(4, w / 2, h)
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`
}

function Chart({ months, width, today }: { months: MonthTotals[]; width: number; today: string }) {
  const [active, setActive] = useState<number | null>(null)
  const plotW = width - MARGIN.left - MARGIN.right
  const plotH = HEIGHT - MARGIN.top - MARGIN.bottom
  const peak = Math.max(0, ...months.map((m) => Math.max(m.income_cents, m.expense_cents)))
  const { max, step } = niceScale(peak)
  const band = plotW / months.length
  const barW = Math.min(BAR_MAX, (band - BAR_GAP) * 0.32)
  const y = (cents: number) => MARGIN.top + plotH - (cents / max) * plotH
  const ticks = Array.from({ length: Math.round(max / step) + 1 }, (_, i) => i * step)
  const currentMonth = today.slice(0, 7)

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      const delta = event.key === 'ArrowLeft' ? -1 : 1
      setActive((index) => Math.max(0, Math.min(months.length - 1, (index ?? months.length - 1) + delta)))
    } else if (event.key === 'Escape') {
      setActive(null)
    }
  }

  const focused = active === null ? null : months[active]

  return (
    <div
      className="relative rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-600"
      tabIndex={0}
      aria-label="Gráfico de receitas e despesas por mês. Use as setas para ver cada mês."
      onKeyDown={onKeyDown}
      onFocus={() => setActive((index) => index ?? months.length - 1)}
      onBlur={() => setActive(null)}
      onMouseLeave={() => setActive(null)}
    >
      <svg width={width} height={HEIGHT} role="img" aria-hidden className="block overflow-visible">
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={MARGIN.left} x2={width - MARGIN.right} y1={y(tick)} y2={y(tick)} stroke="#e2e8f0" strokeWidth={1} />
            <text x={MARGIN.left - 8} y={y(tick)} dy="0.32em" textAnchor="end" className="fill-slate-500 text-[11px] tabular-nums">
              {formatCompactCents(tick)}
            </text>
          </g>
        ))}

        {months.map((month, i) => {
          const center = MARGIN.left + band * i + band / 2
          const isActive = active === i
          const isCurrent = month.month.startsWith(currentMonth)
          const dim = active !== null && !isActive
          return (
            <g key={month.month} opacity={dim ? 0.45 : 1} className="transition-opacity duration-150">
              {isActive && (
                <rect x={MARGIN.left + band * i + 2} y={MARGIN.top} width={band - 4} height={plotH} rx={6} fill="#f1f5f9" />
              )}
              <path d={columnPath(center - barW - BAR_GAP / 2, y(month.income_cents), barW, y(0) - y(month.income_cents))} fill={INCOME} {...(isCurrent ? partialStyle(INCOME) : {})} />
              <path d={columnPath(center + BAR_GAP / 2, y(month.expense_cents), barW, y(0) - y(month.expense_cents))} fill={EXPENSE} {...(isCurrent ? partialStyle(EXPENSE) : {})} />
              <text
                x={center}
                y={HEIGHT - 8}
                textAnchor="middle"
                className={`text-[11px] ${isCurrent ? 'fill-slate-900 font-semibold' : 'fill-slate-500'}`}
              >
                {shortMonth(month.month)}
              </text>
              {/* Área de toque maior que as barras: a coluna inteira do mês. */}
              <rect
                x={MARGIN.left + band * i}
                y={MARGIN.top}
                width={band}
                height={plotH + MARGIN.bottom}
                fill="transparent"
                onMouseEnter={() => setActive(i)}
                onClick={() => setActive(i)}
              />
            </g>
          )
        })}
        <line x1={MARGIN.left} x2={width - MARGIN.right} y1={y(0)} y2={y(0)} stroke="#94a3b8" strokeWidth={1} />
      </svg>

      {focused !== null && focused !== undefined && active !== null && (
        <Tooltip
          month={focused}
          partial={focused.month.startsWith(currentMonth)}
          left={MARGIN.left + band * active + band / 2}
          halfBand={band / 2}
          containerWidth={width}
        />
      )}
      <p className="sr-only" aria-live="polite">
        {focused !== null && focused !== undefined
          ? `${longMonth(focused.month)}: receitas ${formatCents(focused.income_cents)}, despesas ${formatCents(focused.expense_cents)}`
          : ''}
      </p>
    </div>
  )
}

const TOOLTIP_W = 208

interface TooltipProps {
  month: MonthTotals
  partial: boolean
  left: number
  halfBand: number
  containerWidth: number
}

/** Fica ao lado da coluna do mês (à direita se couber, senão à esquerda), sem cobrir as barras. */
function Tooltip({ month, partial, left, halfBand, containerWidth }: TooltipProps) {
  const result = month.income_cents - month.expense_cents
  const right = left + halfBand + 4
  const x = right + TOOLTIP_W <= containerWidth ? right : Math.max(0, left - halfBand - 4 - TOOLTIP_W)
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute top-0 rounded-xl border border-slate-200 bg-white p-3 text-sm shadow-lg shadow-slate-900/10"
      style={{ left: x, width: TOOLTIP_W }}
    >
      <p className="font-medium text-slate-900 first-letter:uppercase">
        {longMonth(month.month)}
        {partial && <span className="font-normal text-slate-500"> (até hoje)</span>}
      </p>
      <dl className="mt-2 space-y-1 tabular-nums">
        <TooltipRow color={INCOME} label="Receitas" value={formatCents(month.income_cents)} />
        <TooltipRow color={EXPENSE} label="Despesas" value={formatCents(month.expense_cents)} />
        <div className="flex justify-between gap-3 border-t border-slate-100 pt-1">
          <dt className="text-slate-600">Resultado</dt>
          <dd className={`font-semibold ${result < 0 ? 'text-red-700' : 'text-emerald-700'}`}>
            {result < 0 && '−'}
            {formatCents(Math.abs(result))}
          </dd>
        </div>
      </dl>
    </div>
  )
}

function TooltipRow({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="flex items-center gap-1.5 text-slate-600">
        <span className="size-2 rounded-sm" style={{ backgroundColor: color }} />
        {label}
      </dt>
      <dd className="font-medium text-slate-900">{value}</dd>
    </div>
  )
}

/** Valor sem o "R$": a tabela diz a moeda uma vez, para as colunas caberem no celular. */
function plain(cents: number): string {
  return formatCents(cents).replace(/^R\$\s?/, '')
}

function MonthlyTable({ months, today }: { months: MonthTotals[]; today: string }) {
  const currentMonth = today.slice(0, 7)
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs whitespace-nowrap tabular-nums sm:text-sm">
        <caption className="sr-only">Receitas, despesas e resultado por mês</caption>
        <thead>
          <tr className="border-b border-slate-200 text-left text-slate-600">
            <th scope="col" className="py-2 pr-2 sm:pr-4 font-medium">Mês</th>
            <th scope="col" className="py-2 pr-2 sm:pr-4 text-right font-medium">Receitas</th>
            <th scope="col" className="py-2 pr-2 sm:pr-4 text-right font-medium">Despesas</th>
            <th scope="col" className="py-2 text-right font-medium">Resultado</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {[...months].reverse().map((month) => {
            const result = month.income_cents - month.expense_cents
            return (
              <tr key={month.month}>
                <th scope="row" className="py-2 pr-2 sm:pr-4 text-left font-normal text-slate-900 first-letter:uppercase">
                  {/* Em tela pequena, "dez 26" para as quatro colunas caberem sem rolagem. */}
                  <span className="sm:hidden">{shortMonth(month.month)} {month.month.slice(2, 4)}</span>
                  <span className="max-sm:hidden">{longMonth(month.month)}</span>
                  {month.month.startsWith(currentMonth) && <span className="block text-slate-500 sm:inline"> (até hoje)</span>}
                </th>
                <td className="py-2 pr-2 sm:pr-4 text-right text-slate-900">{plain(month.income_cents)}</td>
                <td className="py-2 pr-2 sm:pr-4 text-right text-slate-900">{plain(month.expense_cents)}</td>
                <td className={`py-2 text-right font-medium ${result < 0 ? 'text-red-700' : 'text-emerald-700'}`}>
                  {result < 0 && '−'}
                  {plain(Math.abs(result))}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-slate-500">Valores em reais (R$).</p>
    </div>
  )
}

/** Largura atual de um elemento, atualizada quando a tela muda de tamanho. */
function useElementWidth<T extends HTMLElement>(): [number, (node: T | null) => void] {
  const [width, setWidth] = useState(0)
  const observer = useRef<ResizeObserver | null>(null)
  const [node, setNode] = useState<T | null>(null)

  useLayoutEffect(() => {
    if (node === null) return
    observer.current = new ResizeObserver(([entry]) => {
      if (entry !== undefined) setWidth(Math.floor(entry.contentRect.width))
    })
    observer.current.observe(node)
    return () => observer.current?.disconnect()
  }, [node])

  return [width, setNode]
}
