import { Check, X } from 'lucide-react'
import { Spinner } from './Button'
import { cx } from './cx'
import css from './Steps.module.css'

export type Step = {
  title: string
  detail?: string
  /** Dato a la derecha: duración, cantidad o motivo de la espera. */
  meta?: string
  state: 'waiting' | 'active' | 'done' | 'failed'
}

const words = { waiting: 'En espera', active: 'En curso', done: 'Completado', failed: 'Con error' }

/** Progreso por pasos. El trazo se llena al completar, como los circuitos del logo. Con `row` van en una línea, si caben. */
export function Steps({ label, steps, row }: { label: string; steps: Step[]; row?: boolean }) {
  const list = (
    <ol className={css.steps} aria-label={label}>
      {steps.map(({ title, detail, meta, state }) => (
        <li key={title} className={cx(css.step, css[state])} aria-current={state === 'active' ? 'step' : undefined}>
          <span className={css.node}>
            {state === 'done' && <Check size={13} strokeWidth={3} aria-hidden />}
            {state === 'failed' && <X size={13} strokeWidth={3} aria-hidden />}
            {state === 'active' && <Spinner />}
          </span>
          <div>
            <strong>{title}</strong>
            <span className="sr-only">, {words[state]}</span>
            {detail && <p>{detail}</p>}
          </div>
          {meta && <span className={css.meta}>{meta}</span>}
        </li>
      ))}
    </ol>
  )
  return row ? <div className={css.row}>{list}</div> : list
}
