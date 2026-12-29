import { cx } from './cx'
import css from './Progress.module.css'

export type ProgressPart = { label: string; value: number; tone: 'ok' | 'accent' | 'warn' | 'danger' | 'neutral' }

/** Avance hacia un total, por partes. La leyenda dice cuánto es cada una. */
export function Progress({
  label,
  parts,
  total,
  legend = true,
}: {
  label: string
  parts: ProgressPart[]
  /** Por defecto, la suma de las partes. */
  total?: number
  legend?: boolean
}) {
  const sum = parts.reduce((all, part) => all + part.value, 0)
  const whole = Math.max(total ?? sum, sum, 1)
  const summary = parts.map((part) => `${part.label}: ${part.value}`).join(', ')
  return (
    <div className={css.progress}>
      <div className={css.bar} role="img" aria-label={`${label}. ${summary}. Total: ${total ?? sum}.`}>
        {parts.map((part) => (
          <span key={part.label} className={css[part.tone]} style={{ width: `${(part.value / whole) * 100}%` }} />
        ))}
      </div>
      {legend && (
        <ul className={css.legend} aria-hidden>
          {parts.map((part) => (
            <li key={part.label}>
              <span className={cx(css.dot, css[part.tone])} />
              {part.label} <strong>{part.value}</strong>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
