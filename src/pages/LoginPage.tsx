import { zodResolver } from '@hookform/resolvers/zod'
import { Wallet } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Navigate, useLocation } from 'react-router'
import { useAuth } from '../auth/authContext'
import { credentialsSchema, type Credentials } from '../auth/schemas'
import { Button } from '../components/ui/Button'
import { Field } from '../components/ui/Field'
import { toUserMessage } from '../lib/errors'
import { supabase } from '../lib/supabase'

type Mode = 'login' | 'signup'

export function LoginPage() {
  const { session } = useAuth()
  const location = useLocation()
  const [mode, setMode] = useState<Mode>('login')
  const [feedback, setFeedback] = useState<{ kind: 'error' | 'info'; text: string } | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Credentials>({ resolver: zodResolver(credentialsSchema) })

  if (session !== null) {
    const from = (location.state as { from?: string } | null)?.from ?? '/'
    return <Navigate to={from} replace />
  }

  const onSubmit = async (values: Credentials) => {
    setFeedback(null)
    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword(values)
      if (error) setFeedback({ kind: 'error', text: toUserMessage(error) })
      return
    }

    const { data, error } = await supabase.auth.signUp(values)
    if (error) {
      setFeedback({ kind: 'error', text: toUserMessage(error) })
    } else if (data.session === null) {
      setFeedback({ kind: 'info', text: 'Conta criada! Confirme pelo link enviado ao seu e-mail e depois entre.' })
    }
  }

  const isLogin = mode === 'login'

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-sm space-y-6 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="space-y-2 text-center">
          <Wallet aria-hidden className="mx-auto size-10 text-emerald-600" />
          <h1 className="text-2xl font-bold text-slate-900">Finanças</h1>
          <p className="text-sm text-slate-600">{isLogin ? 'Entre para ver seu dashboard' : 'Crie sua conta gratuita'}</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <Field label="E-mail" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
          <Field
            label="Senha"
            type="password"
            autoComplete={isLogin ? 'current-password' : 'new-password'}
            error={errors.password?.message}
            {...register('password')}
          />

          {feedback !== null && (
            <p
              role={feedback.kind === 'error' ? 'alert' : 'status'}
              className={`rounded-lg p-3 text-sm ${feedback.kind === 'error' ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-800'}`}
            >
              {feedback.text}
            </p>
          )}

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? 'Aguarde…' : isLogin ? 'Entrar' : 'Criar conta'}
          </Button>
        </form>

        <p className="text-center text-sm text-slate-600">
          {isLogin ? 'Ainda não tem conta?' : 'Já tem conta?'}{' '}
          <button
            type="button"
            className="font-medium text-emerald-700 underline-offset-2 hover:underline"
            onClick={() => {
              setMode(isLogin ? 'signup' : 'login')
              setFeedback(null)
            }}
          >
            {isLogin ? 'Criar conta' : 'Entrar'}
          </button>
        </p>
      </div>
    </main>
  )
}
