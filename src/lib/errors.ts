/**
 * Traduz erros do Supabase/rede para mensagens em português que o usuário entende.
 * Nunca mostramos a mensagem técnica crua na tela.
 */
const authMessages: Record<string, string> = {
  invalid_credentials: 'E-mail ou senha incorretos.',
  email_not_confirmed: 'Confirme seu e-mail antes de entrar. Verifique sua caixa de entrada.',
  user_already_exists: 'Já existe uma conta com este e-mail.',
  email_exists: 'Já existe uma conta com este e-mail.',
  weak_password: 'Senha fraca. Use pelo menos 8 caracteres.',
  over_request_rate_limit: 'Muitas tentativas. Aguarde alguns minutos e tente de novo.',
  over_email_send_rate_limit: 'Muitos e-mails enviados. Aguarde alguns minutos e tente de novo.',
}

const postgresMessages: Record<string, string> = {
  '23505': 'Já existe um registro com esses dados.',
  '23503': 'Este item está em uso e não pode ser removido.',
  '23514': 'Algum valor está fora do permitido.',
  '42501': 'Você não tem permissão para esta ação.',
}

export const GENERIC_ERROR = 'Algo deu errado. Tente novamente.'

export function toUserMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null) {
    const code = 'code' in error && typeof error.code === 'string' ? error.code : undefined
    if (code !== undefined) {
      const known = authMessages[code] ?? postgresMessages[code]
      if (known !== undefined) return known
    }
    if ('message' in error && error.message === 'Failed to fetch') {
      return 'Sem conexão com o servidor. Verifique sua internet.'
    }
  }
  return GENERIC_ERROR
}
