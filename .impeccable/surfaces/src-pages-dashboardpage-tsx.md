---
version: 1
slug: "src-pages-dashboardpage-tsx"
primary_target: "src/pages/DashboardPage.tsx"
related_targets: []
---

# Dashboard

- Mode: Operate. Primary route `/` (src/pages/DashboardPage.tsx).
- Audience: the author daily ("como está meu mês?") and portfolio reviewers via the demo account.
- Job: in under 5 seconds, know whether the period is positive and whether any budget is over.
- Scope: production screen wired to Supabase; login, transactions page and cents rules untouched.
- Period: opens on current month; presets mês / trimestre / ano / personalizado, kept in URL (?de=&ate=). 12-month chart and account balances ignore the period; budgets only for a single calendar month; previous period = same length immediately before; no base → "—".
- Data: sums in Postgres via security-invoker RPCs (new migration), RLS applies.
- Chart colors: income #059669, expense #c2410c (validated, CVD ΔE 9.4), legend + table view.

## Direction contract

THESIS: The dashboard is a monthly statement you can read in one glance: the result of the period, stated as a sentence-sized ledger line, then the things that change your next decision (budgets over, trend). It refuses the hero-metric card grid of four identical KPI tiles.

OWN-WORLD: Inherits the incumbent app: slate-50 ground, white panels with slate-200 hairline borders and rounded-2xl, emerald-600 accent for actions and positive state, lucide icons at one stroke, system sans with tabular numerals. Expense ink is burnt orange #c2410c in data only; over-budget uses red-700 with icon + label.

STORY: The visitor sees the period result (receitas − despesas = resultado) with change vs the previous period and savings rate, sees which budgets are over or close, scans the 12-month bars, checks account balances, and can launch "Nova transação" or jump to the full list.

FIRST VIEWPORT: Header row: title "Visão geral", period selector (segmented presets + prev/next stepping) and the primary "Nova transação" button at right. Below, one wide statement panel: three figures in a single equation row (Receitas, Despesas, Resultado) with deltas, plus savings rate; under it, budgets (left, 7/12) and accounts (right, 5/12) on desktop. Mobile: one column in the same order, selector scrolls horizontally.

FORM: seed: none (pinned) — layout fixed by the user-approved shape brief: "os números principais numa faixa no topo. Abaixo, os orçamentos e o gráfico ganham a maior área, e saldos e transações ficam como colunas de apoio."

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
