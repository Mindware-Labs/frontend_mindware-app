import { Check, CircleAlert } from 'lucide-react'
import css from './Stepper.module.css'

export type FormStep = {
  title: string
  state?: 'done' | 'problem'
}

/** Pasos de un formulario largo. Se puede ir a cualquiera: nada obliga a llenarlos en orden. */
export function Stepper({
  label,
  steps,
  current,
  onChange,
}: {
  label: string
  steps: FormStep[]
  current: number
  onChange: (index: number) => void
}) {
  return (
    <ol className={css.stepper} aria-label={label}>
      {steps.map(({ title, state }, index) => (
        <li key={title} data-reached={index <= current || undefined}>
          <button
            type="button"
            aria-current={index === current ? 'step' : undefined}
            data-state={state}
            onClick={() => onChange(index)}
          >
            <span className={css.node}>
              {index !== current && state === 'done' ? (
                <Check size={14} strokeWidth={3} aria-hidden />
              ) : index !== current && state === 'problem' ? (
                <CircleAlert size={15} aria-hidden />
              ) : (
                index + 1
              )}
            </span>
            <span className={css.title}>{title}</span>
            {state && <span className="sr-only">{state === 'done' ? ', completo' : ', hay algo que corregir'}</span>}
          </button>
        </li>
      ))}
    </ol>
  )
}
