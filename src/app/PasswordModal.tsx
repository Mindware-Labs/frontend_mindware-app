import { useId, useState, type ReactNode } from 'react'
import { Button, Modal, Notice, PasswordField } from '../ui'
import { useSubmit } from './hooks'
import css from './PasswordModal.module.css'

/** Tarea delicada que pide otra vez la contraseña. Puede llevar otros campos. */
export function PasswordModal({
  open,
  onClose,
  eyebrow,
  title,
  description,
  confirmLabel,
  danger = false,
  problem,
  onConfirm,
  children,
}: {
  open: boolean
  onClose: () => void
  eyebrow?: string
  title: string
  description?: string
  confirmLabel: string
  danger?: boolean
  /** Texto corto del botón mientras otro campo impida enviar. */
  problem?: string
  onConfirm: (password: string) => Promise<void>
  /** Campos previos. Reciben el error que les toque. */
  children?: (errorOf: (field: string) => string | undefined) => ReactNode
}) {
  const id = useId()
  const [password, setPassword] = useState('')
  const form = useSubmit(() => onConfirm(password))
  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={form.busy}
      size="sm"
      eyebrow={eyebrow}
      title={title}
      description={description}
      footer={
        <>
          <Button disabled={form.busy} onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form={id} variant={danger ? 'danger' : 'primary'} loading={form.busy} problem={problem}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <form id={id} className={css.form} noValidate onSubmit={form.submit}>
        {children?.(form.of)}
        <PasswordField
          label="Tu contraseña"
          hint="La que usas tú para entrar a la app."
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={form.of('password')}
        />
        {form.general && <Notice tone="danger" title={form.general} />}
      </form>
    </Modal>
  )
}
