import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { Tone } from './Badge'
import { cx } from './cx'
import css from './Layout.module.css'

/** Bloque con título. No se mete un panel dentro de otro. */
export function Panel({
  icon: Icon,
  title,
  action,
  children,
}: {
  icon?: LucideIcon
  title: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section className={css.panel}>
      <header>
        {Icon && <Icon size={16} aria-hidden />}
        <h3>{title}</h3>
        {action}
      </header>
      <div>{children}</div>
    </section>
  )
}

/** Datos de un elemento, en pares de nombre y valor. Con `strong`, el nombre resalta: para fichas que se leen buscando un dato. */
export function Details({ items, strong }: { items: { label: string; value: ReactNode }[]; strong?: boolean }) {
  return (
    <dl className={css.details} data-strong={strong || undefined}>
      {items.map(({ label, value }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** Pantalla o lista sin contenido: dice qué falta y ofrece el paso siguiente. */
export function EmptyState({
  icon: Icon,
  title,
  children,
  action,
  card = false,
}: {
  icon: LucideIcon
  title: string
  children: ReactNode
  action?: ReactNode
  /** Con su propio marco, cuando no va dentro de una tabla o un panel. */
  card?: boolean
}) {
  return (
    <div className={cx(css.empty, card && css.card)}>
      <span>
        <Icon size={16} aria-hidden />
      </span>
      <h3>{title}</h3>
      <p>{children}</p>
      {action}
    </div>
  )
}

/** Cifras de un vistazo. Con `to`, cada una lleva a su listado. Con `compact` son datos cortos de una ficha, y `action` los cambia. */
export function Stats({
  items,
  compact,
}: {
  items: { label: string; value: ReactNode; icon: LucideIcon; tone?: Tone; detail?: string; to?: string; action?: ReactNode }[]
  compact?: boolean
}) {
  return (
    <ul className={css.stats} data-compact={compact || undefined}>
      {items.map(({ label, value, icon: Icon, tone = 'neutral', detail, to, action }) => {
        const content = (
          <>
            <span>
              {label}
              {action ?? <Icon size={14} data-tone={tone} aria-hidden />}
            </span>
            <strong>{value}</strong>
            {detail && <small>{detail}</small>}
          </>
        )
        return (
          <li key={label}>
            {to ? (
              <Link to={to} className={css.stat}>
                {content}
              </Link>
            ) : (
              <div className={css.stat}>{content}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

/** Ocupa el sitio del contenido mientras carga. */
export function Skeleton({ width = '100%', height = '0.75rem' }: { width?: string; height?: string }) {
  return <span className={css.skeleton} style={{ width, height }} data-skeleton aria-hidden />
}

/** Reparte bloques en columnas según el sitio que haya; sin sitio, van uno debajo de otro. */
export const Columns = ({ children }: { children: ReactNode }) => <div className={css.columns} data-cascade>{children}</div>

/** Varios bloques seguidos dentro de una columna. */
export const Stack = ({ children }: { children: ReactNode }) => <div className={css.stack}>{children}</div>
