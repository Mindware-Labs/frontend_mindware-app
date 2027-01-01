import type { LucideIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import css from './Chapters.module.css'

export type Chapter = { title: string; icon: LucideIcon; content: ReactNode }

/**
 * Algo para leer, dividido en temas: el índice a un lado y el tema al otro.
 * Todos ocupan lo mismo que el más alto, así nada se mueve al pasar. En el teléfono, el índice va arriba.
 */
export function Chapters({
  label,
  chapters,
  current,
  onChange,
}: {
  label: string
  chapters: Chapter[]
  current: number
  onChange: (index: number) => void
}) {
  const [view, setView] = useState({ at: current, turn: 0 })
  if (view.at !== current) setView({ at: current, turn: Math.sign(current - view.at) })
  return (
    <div className={css.chapters}>
      <nav aria-label={label}>
        <ol className={css.index}>
          {chapters.map(({ title, icon: Icon }, index) => (
            <li key={title}>
              <button type="button" aria-current={index === current ? 'step' : undefined} onClick={() => onChange(index)}>
                <Icon size={16} aria-hidden />
                <span>{title}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <div className={css.pages}>
        {chapters.map(({ title, content }, index) => (
          <section
            key={title}
            aria-label={title}
            className={css.page}
            inert={index !== current}
            data-on={index === current || undefined}
            data-turn={(index === current && view.turn) || undefined}
          >
            {content}
          </section>
        ))}
      </div>
    </div>
  )
}
