import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import css from './Layout.module.css'

/** Bloque con título. No se mete un panel dentro de otro. */
export function Panel({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className={css.panel}>
      <header>
        <h3>{title}</h3>
        {action}
      </header>
      <div>{children}</div>
    </section>
  )
}

/** Datos de un elemento, en pares de nombre y valor. */
export function Details({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className={css.details}>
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
}: {
  icon: LucideIcon
  title: string
  children: ReactNode
  action?: ReactNode
}) {
  return (
    <div className={css.empty}>
      <Icon size={24} strokeWidth={1.5} aria-hidden />
      <h3>{title}</h3>
      <p>{children}</p>
      {action}
    </div>
  )
}

/** Ocupa el sitio del contenido mientras carga. */
export function Skeleton({ width = '100%', height = '0.75rem' }: { width?: string; height?: string }) {
  return <span className={css.skeleton} style={{ width, height }} aria-hidden />
}

/** Reparte bloques en columnas según el sitio que haya; sin sitio, van uno debajo de otro. */
export const Columns = ({ children }: { children: ReactNode }) => <div className={css.columns}>{children}</div>

/** Varios bloques seguidos dentro de una columna. */
export const Stack = ({ children }: { children: ReactNode }) => <div className={css.stack}>{children}</div>
