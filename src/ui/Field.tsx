import { CircleAlert } from 'lucide-react'
import { useId, type ComponentProps, type ReactNode } from 'react'
import { cx } from './cx'
import css from './Field.module.css'

export type FieldProps = {
  label: string
  /** Ayuda permanente. No repite la etiqueta. */
  hint?: string
  /** Qué pasa y cómo se arregla. */
  error?: string
  optional?: boolean
}

type ShellProps = FieldProps & {
  counter?: ReactNode
  children: (control: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: true }) => ReactNode
}

/** Etiqueta, ayuda y error comunes a todos los campos. */
export function Shell({ label, hint, error, optional, counter, children }: ShellProps) {
  const id = useId()
  const note = error ?? hint
  return (
    <div className={css.field}>
      <div className={css.top}>
        <label htmlFor={id}>{label}</label>
        {optional && <span>Opcional</span>}
        {counter}
      </div>
      {children({
        id,
        'aria-describedby': note ? `${id}-note` : undefined,
        'aria-invalid': error ? true : undefined,
      })}
      {note && (
        <p id={`${id}-note`} className={cx(css.note, error && css.error)}>
          {error && <CircleAlert size={14} aria-hidden />}
          {note}
        </p>
      )}
    </div>
  )
}

export function TextField({ label, hint, error, optional, ...rest }: FieldProps & ComponentProps<'input'>) {
  return (
    <Shell {...{ label, hint, error, optional }}>
      {(control) => <input type="text" {...rest} {...control} className={css.control} />}
    </Shell>
  )
}

/** Texto largo. Con `limit`, cuenta los caracteres y avisa si se pasa. */
export function TextArea({
  label,
  hint,
  error,
  optional,
  limit,
  value,
  ...rest
}: FieldProps & Omit<ComponentProps<'textarea'>, 'value'> & { value: string; limit?: number }) {
  const over = limit !== undefined && value.length > limit
  const counter = limit !== undefined && (
    <span className={cx(css.counter, over && css.error)}>
      {value.length.toLocaleString('es-DO')} de {limit.toLocaleString('es-DO')}
    </span>
  )
  const excess = over ? `Quita ${value.length - limit} caracteres para poder guardar.` : undefined
  return (
    <Shell {...{ label, hint, optional, counter }} error={error ?? excess}>
      {(control) => <textarea rows={4} {...rest} {...control} value={value} className={css.control} />}
    </Shell>
  )
}
