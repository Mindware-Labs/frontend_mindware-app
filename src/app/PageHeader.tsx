import type { ReactNode } from 'react'
import { useTitle } from './hooks'
import css from './PageHeader.module.css'

/** Título de una pantalla y su acción principal. */
export function PageHeader({ title, action }: { title: string; action?: ReactNode }) {
  useTitle(title)
  return (
    <header className={css.header}>
      <h1>{title}</h1>
      {action}
    </header>
  )
}
