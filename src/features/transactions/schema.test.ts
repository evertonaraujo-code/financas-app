import { describe, expect, it } from 'vitest'
import { transactionFormSchema, type TransactionFormInput } from './schema'

const valid: TransactionFormInput = {
  type: 'expense',
  amount: '1.234,56',
  occurred_on: '2026-12-18',
  account_id: '6f1c1f3e-8a4b-4c55-9d5e-0a1b2c3d4e5f',
  category_id: '7a2d2f4e-9b5c-4d66-8e6f-1b2c3d4e5f60',
  description: '  Mercado  ',
  tags: 'Casa, mercado, casa',
}

describe('transactionFormSchema', () => {
  it('converte valor para centavos e normaliza descrição e tags', () => {
    const result = transactionFormSchema.parse(valid)
    expect(result.amount).toBe(123_456)
    expect(result.description).toBe('Mercado')
    expect(result.tags).toEqual(['casa', 'mercado'])
  })

  it('rejeita valor zero ou inválido com mensagem em português', () => {
    for (const amount of ['0', '0,00', 'abc', '']) {
      const result = transactionFormSchema.safeParse({ ...valid, amount })
      expect(result.success).toBe(false)
      expect(result.error?.issues[0]?.message).toContain('valor maior que zero')
    }
  })

  it('exige conta e categoria', () => {
    const result = transactionFormSchema.safeParse({ ...valid, account_id: '', category_id: '' })
    expect(result.success).toBe(false)
    const messages = result.error?.issues.map((issue) => issue.message)
    expect(messages).toContain('Escolha uma conta')
    expect(messages).toContain('Escolha uma categoria')
  })

  it('aceita tags vazias', () => {
    expect(transactionFormSchema.parse({ ...valid, tags: '' }).tags).toEqual([])
  })
})
