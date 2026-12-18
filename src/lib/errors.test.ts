import { describe, expect, it } from 'vitest'
import { toUserMessage } from './errors'

describe('toUserMessage', () => {
  it('traduz erro de autenticação conhecido', () => {
    expect(toUserMessage({ code: 'invalid_credentials', message: 'Invalid login credentials' })).toBe(
      'E-mail ou senha incorretos.',
    )
  })

  it('traduz erro do Postgres pelo código', () => {
    expect(toUserMessage({ code: '23505', message: 'duplicate key' })).toBe('Já existe um registro com esses dados.')
  })

  it('reconhece falha de rede', () => {
    expect(toUserMessage(new TypeError('Failed to fetch'))).toBe('Sem conexão com o servidor. Verifique sua internet.')
  })

  it('usa mensagem genérica para o resto', () => {
    expect(toUserMessage(new Error('boom'))).toBe('Algo deu errado. Tente novamente.')
    expect(toUserMessage(null)).toBe('Algo deu errado. Tente novamente.')
    expect(toUserMessage('texto')).toBe('Algo deu errado. Tente novamente.')
  })
})
