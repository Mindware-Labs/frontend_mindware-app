import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Button, Notice, PasswordField, TextField } from '../../ui'
import { api } from '../api'
import { useSubmit } from '../hooks'
import { useSession } from '../session'
import css from './Access.module.css'
import { AccessPage } from './AccessPage'
import { passwordHint } from './Forgot'
import { CheckedLink } from './links'

export const Invitation = () => (
  <CheckedLink<{ email: string }>
    path="/invitation/check"
    help="Las invitaciones duran 48 horas y sirven una sola vez. Pide otra a quien te invitó."
  >
    {({ email }, token) => <CreateAccount email={email} token={token} />}
  </CheckedLink>
)

function CreateAccount({ email, token }: { email: string; token: string }) {
  const { setStatus } = useSession()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const form = useSubmit(async () => {
    await api('POST', '/invitation/accept', { token, name, password })
    setStatus({ step: 'setup' })
    void navigate('/entrar', { replace: true })
  })
  return (
    <AccessPage title="Crea tu cuenta">
      <form className={css.form} noValidate onSubmit={form.submit}>
        {/* Para que el gestor de contraseñas guarde la cuenta completa. */}
        <TextField label="Correo" type="email" autoComplete="username" value={email} readOnly />
        <TextField
          label="Tu nombre"
          autoComplete="name"
          autoFocus
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={form.of('name')}
        />
        <PasswordField
          label="Contraseña"
          hint={passwordHint}
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={form.of('password')}
        />
        {(form.general ?? form.of('email')) && <Notice tone="danger" title={form.general ?? form.of('email')!} />}
        <Button type="submit" variant="primary" loading={form.busy}>
          Crear cuenta
        </Button>
      </form>
    </AccessPage>
  )
}
