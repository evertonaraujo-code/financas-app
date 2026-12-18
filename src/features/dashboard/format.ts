const percent = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const compact = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })

/** 12.3 → "12,3%" (sempre sem sinal; o sinal vira ícone e texto na tela). */
export function formatPercent(value: number): string {
  return `${percent.format(Math.abs(value))}%`
}

/** Rótulo curto do eixo do gráfico: 1250000 centavos → "R$ 12,5 mil". */
export function formatCompactCents(cents: number): string {
  return cents === 0 ? 'R$ 0' : `R$ ${compact.format(cents / 100)}`
}

/**
 * Topo "redondo" do eixo Y e o passo entre as linhas de grade.
 * Ex.: maior valor R$ 8.730 → topo R$ 10.000, passo R$ 2.500.
 */
export function niceScale(maxCents: number, ticks = 4): { max: number; step: number } {
  if (maxCents <= 0) return { max: 100_000, step: 25_000 }
  const rough = maxCents / ticks
  const magnitude = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= rough) ?? 10 * magnitude
  return { max: Math.ceil(maxCents / step) * step, step }
}
