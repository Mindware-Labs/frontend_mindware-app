import { Check, Minus, type LucideIcon } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useRef } from 'react'
import css from './Choice.module.css'
import { cx } from './cx'
import { kindClass, type Kind } from './Kind'

type Option<T extends string> = { value: T; label: string; icon?: LucideIcon; detail?: string; kind?: Kind }

type GroupProps<T extends string> = {
  label: string
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
}

export function Checkbox({
  label,
  hideLabel = false,
  checked,
  indeterminate = false,
  disabled,
  onChange,
}: {
  label: string
  hideLabel?: boolean
  checked: boolean
  indeterminate?: boolean
  disabled?: boolean
  onChange: (checked: boolean) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (input.current) input.current.indeterminate = indeterminate
  }, [indeterminate])
  const Mark = indeterminate ? Minus : Check
  return (
    <label className={css.line}>
      <span className={css.box}>
        <input
          ref={input}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
        />
        <Mark size={12} strokeWidth={3.5} aria-hidden />
      </span>
      <span className={cx(hideLabel && 'sr-only')}>{label}</span>
    </label>
  )
}

/** Se aplica al momento. Si hace falta guardar, usa Checkbox. */
export function Switch({
  label,
  detail,
  checked,
  disabled,
  onChange,
}: {
  label: string
  detail?: string
  checked: boolean
  disabled?: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <label className={cx(css.line, css.spread)}>
      <span>
        <strong>{label}</strong>
        {detail && <small>{detail}</small>}
      </span>
      <input
        type="checkbox"
        role="switch"
        className={css.switch}
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
    </label>
  )
}

/** De dos a cuatro opciones cortas que cambian la vista. `count` dice cuánto hay en cada una. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: Omit<GroupProps<T>, 'options'> & { options: (Option<T> & { count?: number })[] }) {
  const name = useId()
  const group = useRef<HTMLFieldSetElement>(null)

  // La pastilla se desliza hasta la opción elegida.
  useLayoutEffect(() => {
    const node = group.current
    if (!node) return
    const place = () => {
      const label = node.querySelector<HTMLElement>('label:has(:checked)')
      // Sin nada elegido no hay pastilla. La primera vez aparece en su sitio, sin venir de otro.
      const first = !node.dataset.chosen
      if (!label) return void delete node.dataset.chosen
      if (first) node.dataset.still = ''
      node.dataset.chosen = 'true'
      node.style.setProperty('--x', `${label.offsetLeft}px`)
      node.style.setProperty('--w', `${label.offsetWidth}px`)
      if (first) {
        void node.offsetWidth
        delete node.dataset.still
      }
    }
    place()
    const watch = new ResizeObserver(place)
    for (const label of node.querySelectorAll('label')) watch.observe(label)
    return () => watch.disconnect()
  }, [value, options.length])

  return (
    <fieldset ref={group} className={css.segmented}>
      <legend className="sr-only">{label}</legend>
      {options.map(({ value: option, label: text, icon: Icon, count }) => (
        <label key={option}>
          <input
            type="radio"
            name={name}
            className="sr-only"
            checked={option === value}
            onChange={() => onChange(option)}
          />
          {Icon && <Icon size={14} aria-hidden />}
          {text}
          {count !== undefined && <span>{count}</span>}
        </label>
      ))}
    </fieldset>
  )
}

/** Opciones que necesitan una explicación para elegir bien. Con `tiles` van una al lado de otra, con el icono grande y el color de su `kind`. */
export function ChoiceCards<T extends string>({ label, options, value, onChange, tiles }: GroupProps<T> & { tiles?: boolean }) {
  const name = useId()
  return (
    <fieldset className={cx(css.cards, tiles && css.tiles)}>
      <legend>{label}</legend>
      {options.map(({ value: option, label: text, detail, icon: Icon, kind }) => (
        <label key={option} className={kind && kindClass(kind)}>
          <input type="radio" name={name} checked={option === value} onChange={() => onChange(option)} />
          <span>
            <strong>{text}</strong>
            {detail && <small>{detail}</small>}
          </span>
          {Icon && <Icon size={tiles ? 22 : 18} aria-hidden />}
        </label>
      ))}
    </fieldset>
  )
}
