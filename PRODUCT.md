# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Dois públicos confirmados:

- **O próprio autor**, que usa o app no dia a dia para controlar as finanças pessoais: registrar receitas e despesas, acompanhar contas e orçamentos, entender para onde vai o dinheiro.
- **Quem avalia o portfólio** (recrutadores, clientes, outros devs), que entra pela conta demo, navega pelo app e lê o código e o README para julgar a qualidade do trabalho.

## Product Purpose

Aplicativo web de controle financeiro pessoal com dashboard analítico. Ao mesmo tempo é ferramenta de uso real e peça de portfólio. Sucesso significa: o autor usa o app de verdade no lugar de planilhas ou outro app, e um avaliador consegue, em poucos minutos com a conta demo, ver um produto completo, confiável e bem construído.

## Positioning

Não há diferencial declarado: é um app de finanças clássico e o objetivo não é competir com Mobills, Organizze e similares. O valor está em fazer bem o essencial, não em uma mecânica inédita. Não inventar alegações de diferenciação.

## Operating Context

- Uso pessoal recorrente: lançar transações, revisar o mês, conferir orçamentos, importar extratos do banco em CSV.
- Avaliação de portfólio: login na conta demo (dados de `supabase/seed/`), navegação rápida pelo dashboard e pelas transações, leitura do README (prints e decisões técnicas virão no fim do projeto).
- Precisa funcionar bem no celular, não só no desktop.

## Capabilities and Constraints

Confirmado no código e no schema (`supabase/migrations/20261218120000_schema_inicial.sql`):

- Autenticação via Supabase Auth; cada usuário só enxerga os próprios dados (RLS em todas as tabelas, FKs compostas `(id, user_id)`).
- **Contas/carteiras** dos tipos corrente, poupança, cartão de crédito, dinheiro e investimento, com saldo inicial e arquivamento.
- **Categorias** de receita ou despesa, cada uma com ícone e cor; o banco impede despesa em categoria de receita.
- **Transações** com valor, data, descrição, tags (até 10), vínculo opcional a recorrência e hash de importação.
- **Recorrências** semanais, mensais ou anuais que geram transações futuras.
- **Orçamentos mensais** por categoria de despesa.
- **Importação de CSV** com detecção de duplicatas (`import_hash`).
- Indicadores financeiros já modelados: taxa de poupança, variação percentual.
- Dinheiro sempre em centavos (`bigint`), nunca float.
- Interface em pt-BR (`lang="pt-BR"`), moeda em real.
- Stack existente: React 19 + TypeScript strict + Vite, Tailwind CSS 4, Supabase, React Router, TanStack Query, React Hook Form + Zod, lucide-react, Vitest, oxlint, GitHub Actions.

Em construção: o dashboard ainda é placeholder ("indicadores e gráficos chegam nas próximas fatias"); hoje existem as telas de login, dashboard e transações.

## Brand Commitments

- Nome: **Finanças**.
- Ícone atual: `Wallet` (lucide) e `public/favicon.svg`.
- Nenhum compromisso de voz ou identidade visual confirmado além disso.

## Evidence on Hand

- Conta demo e transações de exemplo: `supabase/seed/01_usuario_demo.sql`, `supabase/seed/02_transacoes_demo.sql`.
- README em `README.md` (incompleto; prints e decisões técnicas pendentes).
- Não há depoimentos, usuários externos, métricas de uso ou imprensa. Não inventar.

## Product Principles

1. **Uso real primeiro.** Toda tela deve servir ao uso diário do autor; o que só impressiona na demo e atrapalha o uso não entra.
2. **Confiança nos números.** Valores e indicadores têm que estar corretos e ser fáceis de conferir; nada de arredondamento ou dado enganoso.
3. **Completo em poucos minutos.** Um avaliador com a conta demo deve entender o produto inteiro rapidamente, sem tutorial.
4. **Essencial bem feito.** Sem diferencial inventado: qualidade de execução no básico é o objetivo.
5. **Celular é cidadão de primeira classe.** Toda funcionalidade precisa funcionar bem em tela pequena.
