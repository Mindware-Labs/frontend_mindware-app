import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useTitle } from '../hooks'
import { cx } from '../../ui/cx'
import css from './Access.module.css'
import { arrived } from './passage'

let opened = false

/** Marco de las pantallas que se ven sin haber entrado. */
export function AccessPage({
  title,
  intro,
  note,
  settle = false,
  children,
}: {
  title: string
  intro?: ReactNode
  /** Bloque bajo el formulario, separado por un filete. */
  note?: ReactNode
  /** La tarjeta baja y vuelve cuando el envío no prospera. */
  settle?: boolean
  children?: ReactNode
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  // La tarjeta sube solo la primera vez; entre pantallas se queda en su sitio.
  const [first] = useState(!opened)
  useTitle(title)
  useLayoutEffect(() => {
    opened = true
    arrived()
  }, [title])
  // Al cambiar de paso, quien usa lector de pantalla oye el título nuevo.
  useEffect(() => {
    if (!heading.current?.closest('main')?.contains(document.activeElement)) heading.current?.focus()
  }, [title])
  return (
    <main className={css.page}>
      <div className={cx(css.card, first && css.first, settle && css.settle)}>
        <img className={css.brand} src="/mindware-labs.webp" alt="Mindware Labs" width={164} height={42} />
        <div className={css.screen}>
          <header>
            <h1 ref={heading} tabIndex={-1}>
              {title}
            </h1>
            {intro && <p>{intro}</p>}
          </header>
          <div className={css.content}>{children}</div>
          {note && <div className={css.note}>{note}</div>}
        </div>
      </div>
      <p className={css.foot}>© {new Date().getFullYear()} Mindware Labs</p>
    </main>
  )
}
