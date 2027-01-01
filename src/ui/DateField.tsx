import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { useRef, useState, type KeyboardEvent } from 'react'
import { IconButton } from './Button'
import { cx } from './cx'
import css from './DateField.module.css'
import { Shell, type FieldProps } from './Field'
import field from './Field.module.css'
import popup from './Popup.module.css'
import { stopEscape, usePopup } from './usePopup'

/* Las fechas son textos AAAA-MM-DD. Se calculan en UTC para que la zona horaria no mueva el día. */
const parse = (day: string) => new Date(`${day}T00:00:00Z`)
const format = (date: Date) => date.toISOString().slice(0, 10)
const intl = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('es-DO', { ...options, timeZone: 'UTC' })

const short = intl({ weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
const brief = intl({ day: 'numeric', month: 'short' })
const long = intl({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const monthName = intl({ month: 'long', year: 'numeric' })

const addDays = (day: string, count: number) => {
  const date = parse(day)
  date.setUTCDate(date.getUTCDate() + count)
  return format(date)
}

const daysInMonth = (day: string) => {
  const date = parse(day)
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate()
}

/** Del 31 de enero pasa al 28 de febrero, no a marzo. */
const addMonths = (day: string, count: number) => {
  const date = parse(day)
  const first = format(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + count, 1)))
  return addDays(first, Math.min(date.getUTCDate(), daysInMonth(first)) - 1)
}

const month = (day: string) => day.slice(0, 7)

/** El día de hoy en República Dominicana, esté donde esté el equipo. */
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santo_Domingo' }).format(new Date())

// La semana empieza en domingo, como en los calendarios dominicanos.
const weekdays = [
  ['do', 'domingo'],
  ['lu', 'lunes'],
  ['ma', 'martes'],
  ['mi', 'miércoles'],
  ['ju', 'jueves'],
  ['vi', 'viernes'],
  ['sá', 'sábado'],
] as const

/** Atajos sobre el calendario. */
const presets = [
  ['Hoy', 0],
  ['Mañana', 1],
  ['+3 días', 3],
  ['+1 sem.', 7],
] as const

export function DateField({
  label,
  hint,
  error,
  compact,
  // Un filtro siempre se puede quitar.
  optional = compact,
  value,
  onChange,
  onBlur,
  min,
  max,
  placeholder = 'Elige una fecha',
  disabled,
  name,
}: FieldProps & {
  /** AAAA-MM-DD, o vacío. */
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
  min?: string
  max?: string
  placeholder?: string
  disabled?: boolean
  name?: string
}) {
  'use no memo' // Lee el reloj: tiene que calcularse otra vez en cada pintada.
  const now = today()
  const clamp = (day: string) => (min && day < min ? min : max && day > max ? max : day)
  const start = clamp(value || now)

  const typed = useRef({ text: '', at: 0 })
  // `turn` indica hacia dónde se pasó de mes, para que el calendario entre por ese lado.
  const [{ active, turn }, setView] = useState({ active: start, turn: 0 })

  const { id, isOpen, show, close, open, triggerProps, panelProps } = usePopup({
    // En pantallas táctiles los días crecen.
    width: (control) => (control > 40 ? 336 : 276),
    height: (control) => (control > 40 ? 480 : 322),
    onOpen: () => setView({ active: start, turn: 0 }),
    onBlur,
  })

  const move = (to: string) => {
    const day = clamp(to)
    setView({ active: day, turn: Math.sign(month(day).localeCompare(month(active))) })
  }

  const allowed = (day: string) => clamp(day) === day

  const choose = (day: string) => {
    if (!allowed(day)) return
    if (day !== value) onChange(day)
    close()
  }

  /** Teclear «15» va al día 15 del mes visible. */
  const jump = (digit: string, from: string) => {
    const at = Date.now()
    const text = at - typed.current.at < 900 ? (typed.current.text + digit).slice(-2) : digit
    typed.current = { text, at }
    const day = [Number(text), Number(digit)].find((n) => n >= 1 && n <= daysInMonth(from))
    if (day) move(`${month(from)}-${String(day).padStart(2, '0')}`)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const { key } = event
    const digit = /^\d$/.test(key)

    if (optional && value && (key === 'Delete' || key === 'Backspace')) {
      event.preventDefault()
      onChange('')
      return close()
    }
    if (!isOpen()) {
      if (!digit && !['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(key)) return
      event.preventDefault()
      show()
      if (digit) jump(key, start)
      return
    }
    if (key === 'Escape') {
      stopEscape(event)
      return close()
    }
    if (key === 'Enter' || key === ' ') {
      event.preventDefault()
      return choose(active)
    }
    if (digit) {
      event.preventDefault()
      return jump(key, active)
    }
    const weekday = parse(active).getUTCDay()
    const step = event.shiftKey ? 12 : 1
    const targets: Record<string, () => string> = {
      ArrowLeft: () => addDays(active, -1),
      ArrowRight: () => addDays(active, 1),
      ArrowUp: () => addDays(active, -7),
      ArrowDown: () => addDays(active, 7),
      Home: () => addDays(active, -weekday),
      End: () => addDays(active, 6 - weekday),
      PageUp: () => addMonths(active, -step),
      PageDown: () => addMonths(active, step),
    }
    const target = targets[key]
    if (!target) return
    event.preventDefault()
    move(target())
  }

  const first = `${month(active)}-01`
  const origin = addDays(first, -parse(first).getUTCDay())
  const weeks = [0, 1, 2, 3, 4, 5].map((week) => weekdays.map((_, day) => addDays(origin, week * 7 + day)))

  return (
    <Shell {...{ label, hint, error, optional, compact }}>
      {(control) => (
        <>
          <button
            {...control}
            {...triggerProps}
            className={cx(field.control, popup.trigger, compact && popup.compact)}
            disabled={disabled}
            aria-haspopup="dialog"
            aria-activedescendant={open ? `${id}-${active}` : undefined}
            onKeyDown={onKeyDown}
          >
            {compact && <CalendarDays size={14} aria-hidden />}
            <span className={cx(!value && !compact && popup.placeholder)}>
              {value ? `${compact ? `${label}: ` : ''}${(compact ? brief : short).format(parse(value))}` : compact ? label : placeholder}
            </span>
            {compact ? (
              <ChevronDown size={12} className={popup.arrow} aria-hidden />
            ) : (
              <CalendarDays size={16} aria-hidden />
            )}
          </button>
          <div {...panelProps} role="dialog" aria-label={`Calendario: ${label}`} className={cx(popup.panel, css.calendar)}>
            <div className={css.top}>
              <span>{label}</span>
              {optional && value && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => {
                    onChange('')
                    close()
                  }}
                >
                  Quitar
                </button>
              )}
            </div>
            <div className={css.presets}>
              {presets.map(([text, days]) => {
                const day = addDays(now, days)
                return (
                  <button
                    key={text}
                    type="button"
                    tabIndex={-1}
                    aria-pressed={day === value}
                    disabled={!allowed(day)}
                    onClick={() => choose(day)}
                  >
                    {text}
                  </button>
                )
              })}
            </div>
            <div className={css.month}>
              <div className={css.head}>
                <p aria-live="polite">{monthName.format(parse(active))}</p>
                <IconButton
                  icon={ChevronLeft}
                  label="Mes anterior"
                  variant="secondary"
                  size="xs"
                  tabIndex={-1}
                  disabled={!!min && month(active) <= month(min)}
                  onClick={() => move(addMonths(active, -1))}
                />
                <IconButton
                  icon={ChevronRight}
                  label="Mes siguiente"
                  variant="secondary"
                  size="xs"
                  tabIndex={-1}
                  disabled={!!max && month(active) >= month(max)}
                  onClick={() => move(addMonths(active, 1))}
                />
              </div>
              <div role="grid" aria-label={monthName.format(parse(active))} className={css.grid}>
                <div role="row" className={css.week}>
                  {weekdays.map(([text, full]) => (
                    <span key={text} role="columnheader" aria-label={full}>
                      {text}
                    </span>
                  ))}
                </div>
                <div key={month(active)} role="rowgroup" className={css.days} data-turn={turn || undefined}>
                  {weeks.map((week) => (
                    <div key={week[0]} role="row" className={css.week}>
                      {week.map((day) => (
                        <div
                          key={day}
                          id={`${id}-${day}`}
                          role="gridcell"
                          aria-label={long.format(parse(day))}
                          aria-selected={day === value}
                          aria-disabled={!allowed(day) || undefined}
                          aria-current={day === now ? 'date' : undefined}
                          data-active={day === active || undefined}
                          data-outside={month(day) !== month(active) || undefined}
                          className={css.day}
                          onClick={() => choose(day)}
                        >
                          {Number(day.slice(8))}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
          {name && <input type="hidden" name={name} value={value} disabled={disabled} />}
        </>
      )}
    </Shell>
  )
}
