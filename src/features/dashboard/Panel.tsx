import { RotateCw } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import { Button } from '../../components/ui/Button'
import { GENERIC_ERROR, toUserMessage } from '../../lib/errors'

interface PanelProps {
  title: string
  /** Texto curto ao lado do título (ex.: "dezembro de 2026"). */
  meta?: ReactNode
  action?: ReactNode
  children: ReactNode
  className?: string
}

/** Bloco do dashboard: título, ação opcional e conteúdo, ligados por aria-labelledby. */
export function Panel({ title, meta, action, children, className = '' }: PanelProps) {
  const titleId = useId()
  return (
    <section aria-labelledby={titleId} className={`rounded-2xl border border-slate-200 bg-white ${className}`}>
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-5 pt-5">
        <h2 id={titleId} className="text-base font-semibold text-slate-900">
          {title}
          {meta !== undefined && <span className="ml-2 text-sm font-normal text-slate-500">{meta}</span>}
        </h2>
        {action}
      </header>
      <div className="px-5 pt-4 pb-5">{children}</div>
    </section>
  )
}

/** Erro de uma seção só: as outras continuam funcionando. */
export function PanelError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  // A mensagem genérica já pede para tentar de novo; o botão logo abaixo diz isso melhor.
  const detail = toUserMessage(error)
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-800">
      <p>
        Não foi possível carregar estes dados.
        {detail !== GENERIC_ERROR && ` ${detail}`}
      </p>
      <Button variant="secondary" onClick={onRetry}>
        <RotateCw aria-hidden className="size-4" />
        Tentar novamente
      </Button>
    </div>
  )
}

/** Bloco cinza no lugar do conteúdo enquanto carrega (anima só se o sistema permitir movimento). */
export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden className={`rounded-md bg-slate-200/70 motion-safe:animate-pulse ${className}`} />
}
