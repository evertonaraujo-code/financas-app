const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

/** 123456 → "R$ 1.234,56" */
export function formatCents(cents: number): string {
  return brl.format(cents / 100)
}

/**
 * Converte o texto digitado pelo usuário em centavos inteiros.
 * Aceita "1234,56", "1.234,56", "R$ 1.234,56", "1234.56" e "1234".
 * Retorna null se o texto não for um valor válido (vazio, letras, mais de 2 casas).
 *
 * Não usa parseFloat no valor inteiro: separa reais e centavos como texto,
 * para nunca passar por um número com vírgula flutuante.
 */
export function parseMoneyInput(input: string): number | null {
  const cleaned = input.replace(/R\$/i, '').replace(/\s/g, '')
  if (cleaned === '') return null

  // Milhar só com "." (padrão brasileiro); decimal com "," ou "." e até 2 dígitos.
  const match = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:[.,](\d{1,2}))?$/.exec(cleaned)
  if (match === null) return null

  const reais = (match[1] ?? '').replace(/[.,]/g, '')
  const centavos = (match[2] ?? '').padEnd(2, '0')
  const total = Number(reais) * 100 + Number(centavos)

  return Number.isSafeInteger(total) ? total : null
}

/** 123456 → "1234,56" (para preencher o campo ao editar) */
export function centsToInput(cents: number): string {
  const reais = Math.trunc(cents / 100)
  const centavos = String(Math.abs(cents % 100)).padStart(2, '0')
  return `${reais},${centavos}`
}
