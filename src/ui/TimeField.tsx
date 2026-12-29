import { Clock } from 'lucide-react'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Button } from './Button'
import { cx } from './cx'
import { Shell, type FieldProps } from './Field'
import field from './Field.module.css'
import popup from './Popup.module.css'
import css from './TimeField.module.css'
import { stopEscape, usePopup } from './usePopup'

type Time = { hour: number; minute: number }

const pad = (n: number) => String(n).padStart(2, '0')
const parse = (value: string): Time => {
  const [hour = 0, minute = 0] = value.split(':').map(Number)
  return { hour, minute }
}
const format = ({ hour, minute }: Time) => `${pad(hour)}:${pad(minute)}`
const show12 = ({ hour, minute }: Time) => `${hour % 12 || 12}:${pad(minute)} ${hour < 12 ? 'a. m.' : 'p. m.'}`

const hours = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((n) => ({ value: n % 12, label: String(n) }))
const periods = [
  { value: 0, label: 'a. m.' },
  { value: 1, label: 'p. m.' },
]

/** Hora de 12 horas. Ofrece los minutos de cinco en cinco; tecleando se pone cualquiera. */
export function TimeField({
  label,
  hint,
  error,
  optional,
  value,
  onChange,
  onBlur,
  placeholder = 'Elige una hora',
  initial = '09:00',
  disabled,
  name,
}: FieldProps & {
  /** HH:MM en 24 horas, o vacío. */
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
  placeholder?: string
  /** Dónde se abre si no hay hora elegida. */
  initial?: string
  disabled?: boolean
  name?: string
}) {
  const time = parse(value || initial)
  const before = useRef(value)
  const typed = useRef({ text: '', at: 0 })
  const [column, setColumn] = useState(0)

  const { id, panel, isOpen, show, close, open, triggerProps, panelProps } = usePopup({
    width: (control) => control * 5 + 40,
    height: (control) => control * 6 + 56,
    onOpen: () => {
      before.current = value
      typed.current = { text: '', at: 0 }
      setColumn(0)
    },
    onBlur,
  })

  const minutes = [...new Set([...Array.from({ length: 12 }, (_, i) => i * 5), time.minute])]
    .sort((a, b) => a - b)
    .map((n) => ({ value: n, label: pad(n) }))

  const set = (change: Partial<Time>) => {
    const next = format({ ...time, ...change })
    if (next !== value) onChange(next)
  }

  const columns = [
    {
      label: 'Hora',
      options: hours,
      current: time.hour % 12,
      pick: (n: number) => set({ hour: n + (time.hour < 12 ? 0 : 12) }),
    },
    { label: 'Minutos', options: minutes, current: time.minute, pick: (n: number) => set({ minute: n }) },
    {
      label: 'Mañana o tarde',
      options: periods,
      current: time.hour < 12 ? 0 : 1,
      pick: (n: number) => set({ hour: (time.hour % 12) + n * 12 }),
    },
  ]

  // Al abrir, lo elegido queda centrado; después, solo se desplaza si hace falta.
  const centered = useRef(false)
  useEffect(() => {
    if (!open) {
      centered.current = false
      return
    }
    for (const option of panel.current?.querySelectorAll<HTMLElement>('[aria-selected=true]') ?? []) {
      const list = option.parentElement!
      const middle = option.offsetTop - (list.clientHeight - option.offsetHeight) / 2
      if (!centered.current) list.scrollTop = middle
      else option.scrollIntoView({ block: 'nearest' })
    }
    centered.current = true
  }, [open, value, panel])

  const done = () => {
    if (!value) onChange(format(time))
    close()
  }

  /** Teclear «630» pone 6:30, y «18» se entiende como las 6 de la tarde. */
  const type = (digit: string, column: number) => {
    const at = Date.now()
    const text = at - typed.current.at < 900 ? typed.current.text + digit : digit
    const n = Number(text)
    typed.current = { text, at }
    if (column === 1) {
      if (n > 59) return
      set({ minute: n })
      if (text.length === 2) setColumn(2)
    } else {
      if (n > 23) return
      const late = time.hour >= 12
      set({ hour: n > 12 || text.startsWith('0') ? n : (n % 12) + (late ? 12 : 0) })
      const complete = text.length === 2 || n > 2
      setColumn(complete ? 1 : 0)
      if (!complete) return
    }
    if (text.length === 2 || column !== 1) typed.current = { text: '', at: 0 }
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
      if (digit) type(key, 0)
      return
    }
    if (key === 'Escape') {
      stopEscape(event)
      if (value !== before.current) onChange(before.current)
      return close()
    }
    if (key === 'Tab') return
    event.preventDefault()
    if (key === 'Enter' || key === ' ') return done()
    if (digit) return type(key, column)
    if (key === 'ArrowLeft') return setColumn(Math.max(column - 1, 0))
    if (key === 'ArrowRight' || key === ':') return setColumn(Math.min(column + 1, 2))
    if (/^[ap]$/i.test(key)) return columns[2]!.pick(key.toLowerCase() === 'a' ? 0 : 1)

    const { options, current, pick } = columns[column]!
    const index = options.findIndex((option) => option.value === current)
    const count = options.length
    const next = {
      ArrowUp: column === 2 ? 0 : (index - 1 + count) % count,
      ArrowDown: column === 2 ? 1 : (index + 1) % count,
      Home: 0,
      End: count - 1,
    }[key]
    if (next !== undefined) pick(options[next]!.value)
  }

  return (
    <Shell {...{ label, hint, error, optional }}>
      {(control) => (
        <>
          <button
            {...control}
            {...triggerProps}
            className={cx(field.control, popup.trigger)}
            disabled={disabled}
            aria-haspopup="dialog"
            aria-activedescendant={open ? `${id}-${column}-${columns[column]!.current}` : undefined}
            onKeyDown={onKeyDown}
          >
            <span className={cx(!value && popup.placeholder)}>{value ? show12(time) : placeholder}</span>
            <Clock size={16} aria-hidden />
          </button>
          <div {...panelProps} role="dialog" aria-label={`Reloj: ${label}`} className={popup.panel}>
            <div className={css.columns}>
              {columns.map(({ label: title, options, current, pick }, index) => (
                <div
                  key={title}
                  role="listbox"
                  aria-label={title}
                  data-active={index === column || undefined}
                  className={css.column}
                >
                  {options.map((option) => (
                    <div
                      key={option.value}
                      id={`${id}-${index}-${option.value}`}
                      role="option"
                      aria-selected={option.value === current}
                      className={css.option}
                      onClick={() => {
                        setColumn(index)
                        pick(option.value)
                      }}
                    >
                      {option.label}
                    </div>
                  ))}
                </div>
              ))}
            </div>
            <div className={css.foot}>
              {optional && value && (
                <Button
                  variant="ghost"
                  size="sm"
                  tabIndex={-1}
                  onClick={() => {
                    onChange('')
                    close()
                  }}
                >
                  Quitar
                </Button>
              )}
              <Button size="sm" tabIndex={-1} onClick={done}>
                Listo
              </Button>
            </div>
          </div>
          {name && <input type="hidden" name={name} value={value} disabled={disabled} />}
        </>
      )}
    </Shell>
  )
}
