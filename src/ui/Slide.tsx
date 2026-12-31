import type { ReactNode } from 'react'
import css from './Slide.module.css'

/** Contenido que se cambia por otro en el mismo sitio. Al cambiar `view`, lo nuevo entra desde la derecha (1) o la izquierda (-1). */
export function Slide({ view, turn, children }: { view: string | number; turn: number; children: ReactNode }) {
  return (
    <div key={view} className={css.slide} data-turn={turn || undefined}>
      {children}
    </div>
  )
}
