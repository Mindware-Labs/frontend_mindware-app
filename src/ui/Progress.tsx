import { cx } from './cx'
import css from './Progress.module.css'

export type ProgressPart = { label: string; value: number; tone: 'ok' | 'accent' | 'warn' | 'danger' | 'neutral' }

/** Avance hacia un total, por partes. La leyenda dice cuánto es cada una. */
export function Progress({
  label,
  parts,
  total,
  legend = true,
  inline = false,
}: {
  label: string
  parts: ProgressPart[]
  /** Por defecto, la suma de las partes. */
  total?: number
  legend?: boolean
  /** En una sola línea, junto a otros controles. Solo nombra las partes que tienen algo. */
  inline?: boolean
}) {
  const sum = parts.reduce((all, part) => all + part.value, 0)
  const whole = Math.max(total ?? sum, sum, 1)
  const summary = parts.map((part) => `${part.label}: ${part.value}`).join(', ')
  const said = { role: 'img', 'aria-label': `${label}. ${summary}. Total: ${total ?? sum}.` }
  return (
    <div className={cx(css.progress, inline && css.inline)} {...(inline && said)}>
      <div className={css.bar} {...(!inline && said)}>
        {parts.map((part) => (
          <span key={part.label} className={css[part.tone]} style={{ width: `${(part.value / whole) * 100}%` }} />
        ))}
      </div>
      {legend && (
        <ul className={css.legend} aria-hidden>
          {(inline ? parts.filter((part) => part.value > 0) : parts).map((part) => (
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
