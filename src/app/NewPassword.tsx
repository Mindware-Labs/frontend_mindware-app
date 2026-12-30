import { useState } from 'react'
import { missingRules, PasswordField, PasswordStrength } from '../ui'
import { ApiError } from './api'

/**
 * Contraseña nueva, escrita dos veces. `check` va al empezar el envío: si algo falta, lo dice en su campo.
 * `problem` es el texto corto para el botón mientras no se pueda enviar.
 */
export function useNewPassword(field = 'password') {
  const [value, setValue] = useState('')
  const [repeat, setRepeat] = useState('')
  const [checked, setChecked] = useState<string>()
  const missing = missingRules(value)
  // Mientras se escribe la segunda, solo avisa si ya se desvió de la primera.
  const differs = !value.startsWith(repeat)
  return {
    field,
    value,
    setValue,
    repeat,
    setRepeat,
    differs,
    /** Un error del servidor deja de mostrarse al cambiar lo escrito. */
    fresh: checked === value,
    problem:
      value && missing
        ? missing === 1
          ? 'Falta 1 requisito'
          : `Faltan ${missing} requisitos`
        : differs
          ? 'No coinciden'
          : undefined,
    check: () => {
      setChecked(value)
      if (!value) throw new ApiError(0, 'Escribe una contraseña.', field)
      if (missing) throw new ApiError(0, 'Aún falta cumplir algún requisito.', field)
      if (!repeat) throw new ApiError(0, 'Repite la contraseña para confirmarla.', 'repeat')
      if (repeat !== value) throw new ApiError(0, 'Las contraseñas no coinciden.', 'repeat')
    },
    clear: () => {
      setValue('')
      setRepeat('')
      setChecked(undefined)
    },
  }
}

export function NewPasswordFields({
  form,
  errorOf,
  label = 'Contraseña nueva',
  autoFocus,
}: {
  form: ReturnType<typeof useNewPassword>
  errorOf: (field: string) => string | undefined
  label?: string
  autoFocus?: boolean
}) {
  const complete = form.value !== '' && form.repeat === form.value
  return (
    <>
      <PasswordField
        label={label}
        placeholder="••••••••••••"
        autoComplete="new-password"
        autoFocus={autoFocus}
        required
        value={form.value}
        onChange={(event) => form.setValue(event.target.value)}
        error={form.fresh ? errorOf(form.field) : undefined}
      />
      <PasswordField
        label="Confirmar contraseña"
        placeholder="••••••••••••"
        autoComplete="new-password"
        required
        value={form.repeat}
        onChange={(event) => form.setRepeat(event.target.value)}
        error={form.differs ? 'Las contraseñas no coinciden.' : complete ? undefined : errorOf('repeat')}
      />
      <PasswordStrength value={form.value} />
    </>
  )
}
