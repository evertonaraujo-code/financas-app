import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Button } from '../../components/ui/Button'
import { Field } from '../../components/ui/Field'
import { SelectField } from '../../components/ui/SelectField'
import { todayISO } from '../../lib/dates'
import { toUserMessage } from '../../lib/errors'
import { centsToInput } from '../../lib/money'
import { useAccounts, useCategories } from '../catalog/queries'
import { useSaveTransaction, type Transaction } from './queries'
import { transactionFormSchema, type TransactionFormInput, type TransactionFormOutput } from './schema'

interface TransactionFormProps {
  transaction?: Transaction | undefined
  onDone: () => void
}

function toDefaults(transaction: Transaction | undefined, firstAccountId: string): TransactionFormInput {
  if (transaction === undefined) {
    return {
      type: 'expense',
      amount: '',
      occurred_on: todayISO(),
      account_id: firstAccountId,
      category_id: '',
      description: '',
      tags: '',
    }
  }
  return {
    type: transaction.type,
    amount: centsToInput(transaction.amount_cents),
    occurred_on: transaction.occurred_on,
    account_id: transaction.account_id,
    category_id: transaction.category_id,
    description: transaction.description,
    tags: transaction.tags.join(', '),
  }
}

export function TransactionForm({ transaction, onDone }: TransactionFormProps) {
  const accounts = useAccounts()
  const categories = useCategories()
  const save = useSaveTransaction()
  const [submitError, setSubmitError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<TransactionFormInput, unknown, TransactionFormOutput>({
    resolver: zodResolver(transactionFormSchema),
    defaultValues: toDefaults(transaction, accounts.data?.[0]?.id ?? ''),
  })

  const type = useWatch({ control, name: 'type' })
  const availableCategories = (categories.data ?? []).filter((category) => category.kind === type)

  const onSubmit = async (values: TransactionFormOutput) => {
    setSubmitError(null)
    const { amount, ...rest } = values
    try {
      await save.mutateAsync({ id: transaction?.id, values: { ...rest, amount_cents: amount } })
      onDone()
    } catch (error) {
      setSubmitError(toUserMessage(error))
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <fieldset>
        <legend className="mb-1 text-sm font-medium text-slate-700">Tipo</legend>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              ['expense', 'Despesa', 'peer-checked:border-red-500 peer-checked:bg-red-50 peer-checked:text-red-700'],
              ['income', 'Receita', 'peer-checked:border-emerald-500 peer-checked:bg-emerald-50 peer-checked:text-emerald-700'],
            ] as const
          ).map(([value, label, checkedClass]) => (
            <label key={value} className="cursor-pointer">
              <input
                type="radio"
                value={value}
                className="peer sr-only"
                {...register('type', { onChange: () => setValue('category_id', '') })}
              />
              <span
                className={`block rounded-lg border border-slate-300 px-3 py-2 text-center text-sm font-medium text-slate-600 peer-focus-visible:outline-2 peer-focus-visible:outline-emerald-600 ${checkedClass}`}
              >
                {label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Valor (R$)" inputMode="decimal" placeholder="0,00" error={errors.amount?.message} {...register('amount')} />
        <Field label="Data" type="date" error={errors.occurred_on?.message} {...register('occurred_on')} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label="Categoria" error={errors.category_id?.message} {...register('category_id')}>
          <option value="">Selecione…</option>
          {availableCategories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </SelectField>
        <SelectField label="Conta" error={errors.account_id?.message} {...register('account_id')}>
          <option value="">Selecione…</option>
          {(accounts.data ?? []).map((account) => (
            <option key={account.id} value={account.id}>
              {account.name}
            </option>
          ))}
        </SelectField>
      </div>

      <Field label="Descrição" placeholder="Ex.: Mercado do mês" error={errors.description?.message} {...register('description')} />
      <Field label="Tags (separadas por vírgula)" placeholder="ex.: casa, viagem" error={errors.tags?.message} {...register('tags')} />

      {submitError !== null && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {submitError}
        </p>
      )}

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Salvando…' : 'Salvar'}
        </Button>
      </div>
    </form>
  )
}
