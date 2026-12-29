import type { ReactNode } from 'react'
import css from './Specimen.module.css'

/** Muestra una pieza del sistema sobre su fondo real. */
export function Specimen({
  title,
  note,
  plain = false,
  children,
}: {
  title: string
  note?: string
  /** Sin marco, para piezas que ya traen el suyo. */
  plain?: boolean
  children: ReactNode
}) {
  return (
    <section className={css.specimen}>
      <h2>{title}</h2>
      {note && <p>{note}</p>}
      <div className={plain ? css.plain : css.stage}>{children}</div>
    </section>
  )
}

export const Row = ({ children }: { children: ReactNode }) => <div className={css.row}>{children}</div>
export const Stack = ({ children }: { children: ReactNode }) => <div className={css.stack}>{children}</div>
