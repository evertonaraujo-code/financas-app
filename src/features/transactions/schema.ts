import { z } from 'zod'
import { parseMoneyInput } from '../../lib/money'

const isoDate = /^\d{4}-\d{2}-\d{2}$/

/** Valida o formulário e já converte o valor digitado em centavos. */
export const transactionFormSchema = z.object({
  type: z.enum(['income', 'expense']),
  amount: z
    .string()
    .transform((value, ctx) => {
      const cents = parseMoneyInput(value)
      if (cents === null || cents <= 0) {
        ctx.addIssue({ code: 'custom', message: 'Informe um valor maior que zero, ex.: 1.234,56' })
        return z.NEVER
      }
      return cents
    }),
  occurred_on: z.string().regex(isoDate, 'Informe uma data válida'),
  account_id: z.uuid('Escolha uma conta'),
  category_id: z.uuid('Escolha uma categoria'),
  description: z.string().trim().max(200, 'Máximo de 200 caracteres'),
  tags: z
    .string()
    .transform((value) =>
      [...new Set(value.split(',').map((tag) => tag.trim().toLowerCase()).filter((tag) => tag !== ''))],
    )
    .refine((tags) => tags.length <= 10, 'Máximo de 10 tags')
    .refine((tags) => tags.every((tag) => tag.length <= 30), 'Cada tag pode ter até 30 caracteres'),
})

export type TransactionFormInput = z.input<typeof transactionFormSchema>
export type TransactionFormOutput = z.output<typeof transactionFormSchema>
