import { Check } from 'lucide-react'
import { cx } from './cx'
import css from './PasswordStrength.module.css'
import { missingRules, passwordRules } from './passwordRules'

/** Requisitos de una contraseña nueva: cada uno se marca en cuanto se cumple. Va bajo el campo. */
export function PasswordStrength({ value }: { value: string }) {
  const missing = missingRules(value)
  const met = passwordRules.length - missing
  const level = !value ? undefined : missing === 0 ? 'done' : met > 1 ? 'fair' : 'weak'
  const left = missing === 1 ? 'falta 1' : `faltan ${missing}`
  const summary =
    level === undefined
      ? `${passwordRules.length} requisitos`
      : level === 'done'
        ? 'Cumple todo'
        : `${level === 'weak' ? 'Débil' : 'Media'} · ${left}`
  return (
    <div className={css.strength}>
      <div className={css.top}>
        <div className={cx(css.bar, level && css[level])} aria-hidden>
          <span />
        </div>
        <p role="status">{summary}</p>
      </div>
      <ul>
        {passwordRules.map((rule) => {
          const ok = rule.met(value)
          return (
            <li key={rule.label} data-met={ok || undefined}>
              <span aria-hidden>
                <Check size={11} strokeWidth={3} />
              </span>
              {rule.label}
              {ok && <span className="sr-only"> (cumplido)</span>}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
