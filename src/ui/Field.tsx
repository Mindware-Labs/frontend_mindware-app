import { Check, CircleAlert, Eye, EyeOff } from 'lucide-react'
import { useId, useState, type ComponentProps, type ReactNode } from 'react'
import { IconButton } from './Button'
import { cx } from './cx'
import css from './Field.module.css'

export type FieldProps = {
  label: string
  /** Ayuda permanente. No repite la etiqueta. */
  hint?: string
  /** Qué pasa y cómo se arregla. */
  error?: string
  optional?: boolean
  /** Marca el campo con un asterisco. */
  required?: boolean
  /** Sin etiqueta a la vista: el propio control dice qué es. Para barras de filtros. */
  compact?: boolean
}

type ShellProps = FieldProps & {
  counter?: ReactNode
  children: (control: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: true }) => ReactNode
}

/** Etiqueta, ayuda y error comunes a todos los campos. */
export function Shell({ label, hint, error, optional, required, compact, counter, children }: ShellProps) {
  const id = useId()
  const note = error ?? hint
  return (
    <div className={css.field}>
      <div className={compact ? 'sr-only' : css.top}>
        <label htmlFor={id}>{label}</label>
        {required && (
          <span className={css.required} aria-hidden>
            *
          </span>
        )}
        {optional && !compact && <span>Opcional</span>}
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

export function TextField({
  label,
  hint,
  error,
  optional,
  required,
  valid = false,
  ...rest
}: FieldProps &
  ComponentProps<'input'> & {
    /** Lo escrito ya es correcto. Solo después de que la persona pase por el campo. */
    valid?: boolean
  }) {
  const checked = valid && !error
  return (
    <Shell {...{ label, hint, error, optional, required }}>
      {(control) => (
        <div className={cx(checked && css.withAction)}>
          <input type="text" {...rest} {...control} required={required} className={css.control} />
          {checked && <Check size={16} className={css.valid} aria-hidden />}
        </div>
      )}
    </Shell>
  )
}

/** Contraseña, con botón para verla. `autoComplete` le dice al gestor si es la actual o una nueva. */
export function PasswordField({
  label,
  hint,
  error,
  required,
  ...rest
}: Omit<FieldProps, 'optional'> &
  Omit<ComponentProps<'input'>, 'type'> & { autoComplete: 'current-password' | 'new-password' | 'off' }) {
  const [shown, setShown] = useState(false)
  return (
    <Shell {...{ label, hint, error, required }}>
      {(control) => (
        <div className={css.withAction}>
          <input
            {...rest}
            {...control}
            type={shown ? 'text' : 'password'}
            required={required}
            autoCapitalize="none"
            spellCheck={false}
            className={css.control}
          />
          <IconButton
            icon={shown ? EyeOff : Eye}
            label={shown ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            size="sm"
            onClick={() => setShown(!shown)}
          />
        </div>
      )}
    </Shell>
  )
}

/** Código de seis cifras. Admite pegarlo con espacios y el que ofrece el teléfono. */
export function CodeField({
  label,
  hint,
  error,
  value,
  onChange,
  ...rest
}: Omit<FieldProps, 'optional'> &
  Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'type'> & { value: string; onChange: (code: string) => void }) {
  return (
    <Shell {...{ label, hint, error }}>
      {(control) => (
        <input
          {...rest}
          {...control}
          value={value}
          onChange={(event) => onChange(event.target.value.replace(/\D/g, '').slice(0, 6))}
          inputMode="numeric"
          autoComplete="one-time-code"
          className={cx(css.control, css.code)}
        />
      )}
    </Shell>
  )
}

/** Texto largo. Con `limit`, cuenta los caracteres y avisa si se pasa. */
/** Texto largo. Empieza en una línea, como los demás campos, y crece con lo que se escribe. */
export function TextArea({
  label,
  hint,
  error,
  optional,
  limit,
  value,
  ...rest
}: FieldProps & Omit<ComponentProps<'textarea'>, 'value' | 'rows'> & { value: string; limit?: number }) {
  const over = limit !== undefined && value.length > limit
  const counter = limit !== undefined && (
    <span className={cx(css.counter, over && css.error)}>
      {value.length.toLocaleString('es-DO')} de {limit.toLocaleString('es-DO')}
    </span>
  )
  const excess = over ? `Quita ${value.length - limit} caracteres para poder guardar.` : undefined
  return (
    <Shell {...{ label, hint, optional, counter }} error={error ?? excess}>
      {(control) => <textarea rows={1} {...rest} {...control} value={value} className={css.control} />}
    </Shell>
  )
}
