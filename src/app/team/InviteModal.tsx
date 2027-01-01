import { ArrowLeft, Send } from 'lucide-react'
import { useId, useState } from 'react'
import { Avatar, Button, Modal, Notice, PasswordField, Slide, TextField } from '../../ui'
import { looksLikeEmail } from '../access/Enter'
import { api, ApiError } from '../api'
import { useSubmit } from '../hooks'
import { usePerson } from '../session'
import css from './Team.module.css'

/** Primero a quién se invita; después, quien invita confirma con su propia contraseña. Así no se confunde con la del invitado. */
export function InviteModal({
  open,
  onClose,
  known,
  onDone,
}: {
  open: boolean
  onClose: () => void
  /** Correos que ya están en el equipo o invitados. */
  known: string[]
  onDone: (name: string) => Promise<void>
}) {
  const me = usePerson()
  const id = useId()
  const [step, setStep] = useState<'datos' | 'confirmar'>('datos')
  const [turn, setTurn] = useState(0)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  // Lo que el servidor no aceptó del primer paso. Se va al corregirlo.
  const [rejected, setRejected] = useState<ApiError>()
  const first = name.trim().split(' ')[0]

  const go = (next: typeof step) => {
    setTurn(next === 'confirmar' ? 1 : -1)
    setStep(next)
  }
  const details = useSubmit(async () => {
    if (name.trim().length < 2) throw new ApiError(422, 'Escribe el nombre.', 'name')
    if (!looksLikeEmail(email)) throw new ApiError(422, 'Escribe un correo completo, como nombre@empresa.com.', 'email')
    if (known.includes(email.trim().toLowerCase())) throw new ApiError(422, 'Ese correo ya está en el equipo o tiene una invitación.', 'email')
    setPassword('')
    go('confirmar')
  })
  const confirm = useSubmit(async () => {
    try {
      await api('POST', '/team/invitations', { name, email, password })
    } catch (problem) {
      if (!(problem instanceof ApiError) || (problem.field !== 'name' && problem.field !== 'email')) throw problem
      setRejected(problem)
      go('datos')
      return
    }
    await onDone(name.trim())
  })
  const errorOf = (field: string) => details.of(field) ?? (rejected?.field === field ? rejected.message : undefined)
  const asking = step === 'confirmar'

  return (
    <Modal
      eyebrow="Equipo"
      open={open}
      onClose={onClose}
      busy={confirm.busy}
      size="sm"
      stage={step}
      title={asking ? 'Confirma que eres tú' : 'Invitar persona'}
      description={
        asking
          ? `Es tu contraseña, la que usas para entrar como ${me.email}. ${first} creará la suya desde su correo.`
          : 'Le llegará un correo para que cree su contraseña. Tendrá los mismos permisos que el resto.'
      }
      footer={
        asking ? (
          <>
            <Button icon={ArrowLeft} disabled={confirm.busy} onClick={() => go('datos')}>
              Volver
            </Button>
            <Button type="submit" form={id} variant="primary" loading={confirm.busy}>
              Confirmar y enviar
            </Button>
          </>
        ) : (
          <>
            <Button onClick={onClose}>Cancelar</Button>
            <Button type="submit" form={id} variant="primary" icon={Send}>
              Enviar invitación
            </Button>
          </>
        )
      }
    >
      <Slide view={step} turn={turn}>
        {asking ? (
          <form id={id} className={css.form} noValidate onSubmit={confirm.submit}>
            <div className={css.guest}>
              <Avatar name={name} />
              <div>
                <span>Vas a invitar a</span>
                <strong>{name.trim()}</strong>
                <span>{email.trim()}</span>
              </div>
            </div>
            <PasswordField
              label="Tu contraseña"
              autoComplete="current-password"
              autoFocus
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              error={confirm.of('password')}
            />
            {confirm.general && <Notice tone="danger" title={confirm.general} />}
          </form>
        ) : (
          <form id={id} className={css.form} noValidate onSubmit={details.submit}>
            <TextField
              label="Nombre"
              placeholder="Laura Gómez"
              autoComplete="off"
              autoFocus
              value={name}
              onChange={(event) => {
                setName(event.target.value)
                setRejected(undefined)
              }}
              error={errorOf('name')}
            />
            <TextField
              label="Correo"
              type="email"
              placeholder="nombre@mindwarelabs.net"
              autoComplete="off"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value)
                setRejected(undefined)
              }}
              error={errorOf('email')}
            />
          </form>
        )}
      </Slide>
    </Modal>
  )
}
