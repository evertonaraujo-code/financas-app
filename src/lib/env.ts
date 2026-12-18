import { z } from 'zod'

const envSchema = z.object({
  VITE_SUPABASE_URL: z.url('VITE_SUPABASE_URL precisa ser uma URL válida'),
  VITE_SUPABASE_PUBLISHABLE_KEY: z.string().min(1, 'VITE_SUPABASE_PUBLISHABLE_KEY não foi definida'),
})

const parsed = envSchema.safeParse(import.meta.env)

if (!parsed.success) {
  const problems = parsed.error.issues.map((issue) => `- ${issue.message}`).join('\n')
  throw new Error(`Configuração ausente. Crie o arquivo .env.local a partir do .env.example:\n${problems}`)
}

export const env = parsed.data
