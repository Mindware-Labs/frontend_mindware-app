import { Check, ChevronDown, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { cx } from './cx'
import { Shell, type FieldProps } from './Field'
import field from './Field.module.css'
import popup from './Popup.module.css'
import css from './Select.module.css'
import { stopEscape, usePopup } from './usePopup'

export type SelectOption<T extends string> = { value: T; label: string; icon?: LucideIcon }

const MAX_HEIGHT = 288

/** Para buscar al teclear sin que importen tildes ni mayúsculas. */
const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

/** Una opción entre muchas. El foco se queda en el campo mientras la lista está abierta. */
export function SelectField<T extends string>({
  label,
  hint,
  error,
  optional,
  options,
  value,
  onChange,
  onBlur,
  placeholder = 'Elige una opción',
  disabled,
  name,
  compact,
  icon: Lead,
  minWidth = compact ? 210 : 0,
}: FieldProps & {
  options: SelectOption<T>[]
  /** Vacío mientras no haya nada elegido. */
  value: T | ''
  onChange: (value: T) => void
  onBlur?: () => void
  placeholder?: string
  disabled?: boolean
  /** Para enviar el valor con un formulario. */
  name?: string
  /** Con `compact`, va delante y no cambia con la opción. */
  icon?: LucideIcon
  minWidth?: number
}) {
  const typed = useRef({ text: '', at: 0 })
  const [active, setActive] = useState(0)

  const chosen = options.findIndex((option) => option.value === value)
  const current = options[chosen]
  // En un filtro sin elegir se lee qué filtra, no «Todos».
  const shown = compact && value === '' ? label : (current?.label ?? placeholder)
  const Icon = Lead ?? current?.icon

  const {
    id,
    panel: list,
    isOpen,
    show,
    close,
    open,
    triggerProps,
    panelProps,
  } = usePopup({
    height: (control) => Math.min(options.length * control + 10, MAX_HEIGHT),
    minWidth,
    shrink: true,
    onOpen: () => setActive(Math.max(chosen, 0)),
    onBlur,
  })

  const choose = (index: number) => {
    const option = options[index]
    if (option && option.value !== value) onChange(option.value)
    close()
  }

  useEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [active, open, list])

  /** Busca la opción que empieza por lo tecleado. */
  const search = (key: string) => {
    const now = Date.now()
    const text = (now - typed.current.at < 600 ? typed.current.text : '') + plain(key)
    typed.current = { text, at: now }
    const from = text.length === 1 ? active + 1 : active
    const order = options.map((_, index) => (from + index) % options.length)
    return order.find((index) => plain(options[index]!.label).startsWith(text))
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const { key } = event
    const searching = typed.current.text !== '' && Date.now() - typed.current.at < 600
    const last = options.length - 1

    if (!isOpen()) {
      const typing = key.length === 1 && key !== ' '
      if (!typing && !['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(key)) return
      event.preventDefault()
      show()
      const found = typing ? search(key) : undefined
      if (found !== undefined) setActive(found)
      return
    }
    if (key === 'Escape') {
      stopEscape(event)
      return close()
    }
    if (key === 'Tab') return choose(active)
    if (key === 'Enter' || (key === ' ' && !searching)) {
      event.preventDefault()
      return choose(active)
    }
    const next =
      { ArrowDown: Math.min(active + 1, last), ArrowUp: Math.max(active - 1, 0), Home: 0, End: last }[key] ??
      (key.length === 1 ? search(key) : undefined)
    if (key.length === 1 || next !== undefined) event.preventDefault()
    if (next !== undefined) setActive(next)
  }

  return (
    <Shell {...{ label, hint, error, optional, compact }}>
      {(control) => (
        <>
          <button
            {...control}
            {...triggerProps}
            className={cx(field.control, popup.trigger, compact && popup.compact)}
            disabled={disabled}
            aria-haspopup="listbox"
            aria-activedescendant={open ? `${id}-${active}` : undefined}
            onKeyDown={onKeyDown}
          >
            {Icon && <Icon size={compact ? 14 : 16} aria-hidden />}
            <span className={cx(!current && popup.placeholder)}>{shown}</span>
            <ChevronDown size={compact ? 12 : 16} className={popup.arrow} aria-hidden />
          </button>
          <div {...panelProps} role="listbox" aria-label={label} className={popup.panel}>
            {options.map(({ value: option, label: text, icon: Icon }, index) => (
              <div
                key={option}
                id={`${id}-${index}`}
                role="option"
                aria-selected={index === chosen}
                data-active={index === active || undefined}
                className={css.option}
                onPointerMove={() => index !== active && setActive(index)}
                onClick={() => choose(index)}
              >
                {Icon && <Icon size={16} aria-hidden />}
                <span>{text}</span>
                {index === chosen && <Check size={14} aria-hidden />}
              </div>
            ))}
          </div>
          {name && <input type="hidden" name={name} value={value} disabled={disabled} />}
        </>
      )}
    </Shell>
  )
}
