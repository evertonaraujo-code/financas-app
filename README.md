# Finanças

Aplicativo web de controle financeiro pessoal com dashboard analítico.

> Em construção. O README completo (prints, decisões técnicas, como rodar) vem no fim do projeto.

## Stack

- React + TypeScript (strict) + Vite
- Tailwind CSS
- Supabase (Postgres + Auth + RLS)
- React Router, TanStack Query, React Hook Form + Zod
- Vitest, oxlint e GitHub Actions

## Rodando localmente

1. Crie um projeto no [Supabase](https://supabase.com) e rode, no SQL Editor, os arquivos de `supabase/migrations/` em ordem.
2. Opcional: rode `supabase/seed/01_usuario_demo.sql` para criar a conta de demonstração.
3. Copie `.env.example` para `.env.local` e preencha a URL e a chave publishable do projeto.
4. Instale e rode:

```bash
npm install
npm run dev        # servidor de desenvolvimento
npm test           # testes unitários
npm run lint       # lint
npm run build      # checagem de tipos + build de produção
```
