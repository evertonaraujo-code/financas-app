/**
 * Taxa de poupança do período, em porcentagem com 1 casa decimal.
 *
 * Fórmula: (receitas - despesas) / receitas * 100
 *
 * Regras (os testes em savingsRate.test.ts descrevem cada uma):
 * - Receitas e despesas chegam em CENTAVOS (números inteiros).
 * - Sem receita (0), não dá para calcular: retorna null.
 * - Gastar mais do que ganhou gera taxa negativa (ex.: -25).
 * - Valor negativo ou com casas decimais é entrada inválida: lança RangeError.
 *
 * EXERCÍCIO: implemente esta função. Veja aulas/financas-01-taxa-poupanca/exercicio.md
 */
export function savingsRate(incomeCents: number, expenseCents: number): number | null {
  if (!Number.isInteger(incomeCents) || !Number.isInteger(expenseCents) || incomeCents < 0 || expenseCents < 0) {
    throw new RangeError("Entradas devem ser números inteiros e não negativos.");
  }

  if (incomeCents === 0) {
    return null;
  }
  return Math.round(((incomeCents - expenseCents) / incomeCents) * 1000) / 10;
}
