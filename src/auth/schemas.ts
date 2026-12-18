import { z } from 'zod'

export const credentialsSchema = z.object({
  email: z.email('Informe um e-mail válido'),
  password: z.string().min(8, 'A senha precisa ter pelo menos 8 caracteres').max(72, 'Senha muito longa'),
})

export type Credentials = z.infer<typeof credentialsSchema>
