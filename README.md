# Finanças

Aplicativo web de controle financeiro pessoal com dashboard analítico.

**Acesse:** https://financas-app-three-wheat.vercel.app

Para explorar sem criar conta, entre com a conta de demonstração:

- e-mail: `demo@financas.test`
- senha: `Demo-MbY00ueT`

> Em construção. As decisões técnicas detalhadas entram no README no fim do projeto.

## Prints

![Dashboard no computador: resultado do mês, orçamentos, gráfico de 12 meses, saldo por conta e últimas transações](docs/prints/dashboard-desktop.png)

<p align="center">
  <img src="docs/prints/dashboard-celular.png" alt="Dashboard no celular, em uma coluna" width="300">
</p>

O dashboard mostra:

- **Resultado do período:** receitas − despesas = resultado, com a variação em relação ao período anterior e a taxa de poupança. Num mês em andamento, compara com o mesmo trecho do mês anterior (1 a 18 de dezembro com 1 a 18 de novembro).
- **Orçamentos:** gasto de cada categoria contra o limite, com os estourados primeiro e uma marca de quanto do mês já passou.
- **Receitas e despesas dos últimos 12 meses:** gráfico com tooltip, navegação pelo teclado e versão em tabela.
- **Saldo por conta** e **últimas transações**.

O período (mês, trimestre, ano ou personalizado) fica na URL, então dá para recarregar ou compartilhar o link.

## Stack

- React + TypeScript (strict) + Vite
- Tailwind CSS
- Supabase (Postgres + Auth + RLS)
- React Router, TanStack Query, React Hook Form + Zod
- Vitest, oxlint e GitHub Actions
- Publicado na Vercel (cada push no `main` gera uma nova versão)

## Rodando localmente

1. Crie um projeto no [Supabase](https://supabase.com) e rode, no SQL Editor, os arquivos de `supabase/migrations/` em ordem.
2. Opcional: rode `supabase/seed/01_usuario_demo.sql` e depois `supabase/seed/02_transacoes_demo.sql` para criar a conta de demonstração com 12 meses de dados.
3. Copie `.env.example` para `.env.local` e preencha a URL e a chave publishable do projeto.
4. Instale e rode:

```bash
npm install
npm run dev        # servidor de desenvolvimento
npm test           # testes unitários
npm run lint       # lint
npm run build      # checagem de tipos + build de produção
```
