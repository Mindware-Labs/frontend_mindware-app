import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useTitle } from './hooks'
import css from './PageHeader.module.css'

/** Barra superior de cada pantalla: dónde estás, el resumen y la acción principal. */
export function PageHeader({
  title,
  back,
  badge,
  summary,
  tabs,
  action,
}: {
  title: string
  /** Pantalla de la que cuelga esta. */
  back?: {
    to: string
    label: string
    /** Para despedir la pantalla antes de irse: quien lo pone se encarga de navegar. */
    onLeave?: () => void
  }
  /** Estado de lo que se está viendo. */
  badge?: ReactNode
  /** Cantidades o un dato corto. */
  summary?: ReactNode
  /** Cambio de vista. */
  tabs?: ReactNode
  action?: ReactNode
}) {
  useTitle(title)
  return (
    <header className={css.header}>
      <div className={css.lead}>
        {back && (
          <Link
            to={back.to}
            className={css.back}
            aria-label={`Volver a ${back.label}`}
            title={`Volver a ${back.label}`}
            onClick={(event) => {
              // Abrir en otra pestaña sigue funcionando como siempre.
              if (!back.onLeave || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
              event.preventDefault()
              back.onLeave()
            }}
          >
            <ArrowLeft size={16} aria-hidden />
          </Link>
        )}
        <h1>{title}</h1>
        {badge}
        {summary && <div className={css.summary}>{summary}</div>}
      </div>
      {(tabs || action) && (
        <div className={css.side}>
          {tabs}
          {action}
        </div>
      )}
    </header>
  )
}
