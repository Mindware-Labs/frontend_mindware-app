import { useEffect, useRef, type ReactNode } from 'react'
import { useTitle } from '../hooks'
import css from './Access.module.css'

/** Marco de las pantallas que se ven sin haber entrado. */
export function AccessPage({ title, intro, children }: { title: string; intro?: ReactNode; children?: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useTitle(title)
  // Al cambiar de paso, quien usa lector de pantalla oye el título nuevo.
  useEffect(() => {
    if (!heading.current?.closest('main')?.contains(document.activeElement)) heading.current?.focus()
  }, [title])
  return (
    <main className={css.page}>
      <div className={css.brand}>
        <img src="/mindware.png" alt="" width={34} height={34} />
        Mindware App
      </div>
      <div className={css.card}>
        <header>
          <h1 ref={heading} tabIndex={-1}>
            {title}
          </h1>
          {intro && <p>{intro}</p>}
        </header>
        {children}
      </div>
    </main>
  )
}
