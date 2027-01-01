import type { LucideIcon } from 'lucide-react'
import css from './SuccessSeal.module.css'

/** Sello animado de una tarea terminada. Solo cuando la pantalla o la ventana entera es la confirmación. */
export function SuccessSeal({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <div className={css.seal} aria-hidden>
      <span className={css.wave} />
      <span className={css.badge}>
        <svg viewBox="0 0 72 72" className={css.ring}>
          <circle cx="36" cy="36" r="33" />
          <circle cx="36" cy="36" r="33" pathLength={1} />
        </svg>
        <span className={css.disc}>
          <svg viewBox="0 0 24 24" className={css.check}>
            <path d="M4 12.5L9.5 18L20 6" pathLength={1} />
          </svg>
        </span>
      </span>
      <span className={css.icon}>
        <Icon size={12} strokeWidth={2.35} />
      </span>
    </div>
  )
}
