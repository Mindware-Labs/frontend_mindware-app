import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Badge, type Tone } from './Badge'
import css from './Timeline.module.css'

export type TimelineItem = {
  id: string | number
  /** Lugar que ocupa desde el principio. No cambia al invertir el orden. */
  step: number
  name: string
  label: string
  icon: LucideIcon
  tone?: Tone
  /** Hora ya escrita; el día va en el grupo. */
  time: string
  dateTime: string
  children: ReactNode
}

/** Cronología por días: un riel con el icono de cada registro y, al lado, su tarjeta. */
export function Timeline({ groups }: { groups: { title: string; items: TimelineItem[] }[] }) {
  return (
    <div className={css.timeline}>
      {groups.map(({ title, items }) => (
        <section key={title}>
          <h3>
            <span>
              {title} ({items.length})
            </span>
          </h3>
          <ol>
            {items.map(({ id, step, name, label, icon: Icon, tone = 'neutral', time, dateTime, children }) => (
              <li key={id} className={css[tone]}>
                <span className={css.node} aria-hidden>
                  <Icon size={14} />
                </span>
                <div className={css.card}>
                  <header>
                    <span className={css.step}>#{step}</span>
                    <strong>{name}</strong>
                    <Badge tone={tone}>{label}</Badge>
                    <time dateTime={dateTime}>{time}</time>
                  </header>
                  {children}
                </div>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  )
}
