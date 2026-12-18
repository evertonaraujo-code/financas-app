/**
 * Variação percentual de um valor em relação ao período anterior,
 * com 1 casa decimal. Usada nos cards do dashboard ("+12% vs mês anterior").
 *
 * Fórmula: (atual - anterior) / |anterior| * 100
 *   (|anterior| = valor absoluto, sem sinal: Math.abs(anterior))
 *
 * Regras (os testes em percentChange.test.ts descrevem cada uma):
 * - Valores chegam em CENTAVOS (números inteiros) e PODEM ser negativos
 *   (ex.: saldo no vermelho).
 * - Anterior e atual iguais a 0: nada mudou, retorna 0.
 * - Só o anterior igual a 0: não existe base para comparar, retorna null.
 * - Sair de -R$ 10 para -R$ 5 é uma MELHORA: resultado positivo (+50).
 * - Valor com casas decimais ou NaN é entrada inválida: lança RangeError.
 *
 * EXERCÍCIO: implemente esta função. Veja aulas/financas-02-variacao-percentual/exercicio.md
 */
export function percentChange(currentCents: number, previousCents: number): number | null {
  if (!Number.isInteger(currentCents) || !Number.isInteger(previousCents)) {
    throw new RangeError("Entradas devem ser números inteiros.");
  }

  if (previousCents === 0) {
    return currentCents === 0 ? 0 : null;
  }

  const change = ((currentCents - previousCents) / Math.abs(previousCents)) * 100;
  return Math.round(change * 10) / 10;
}
