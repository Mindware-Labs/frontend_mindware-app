import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Button, Notice, TextField } from '../../ui'
import { api } from '../api'
import { useSubmit } from '../hooks'
import { NewPasswordFields, useNewPassword } from '../NewPassword'
import { useSession } from '../session'
import css from './Access.module.css'
import { AccessPage } from './AccessPage'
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
  const { refresh } = useSession()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const password = useNewPassword()
  const form = useSubmit(async () => {
    password.check()
    await api('POST', '/invitation/accept', { token, name, password: password.value })
    await refresh()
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
        <NewPasswordFields form={password} errorOf={form.of} label="Contraseña" />
        {(form.general ?? form.of('email')) && <Notice tone="danger" title={form.general ?? form.of('email')!} />}
        <Button type="submit" variant="primary" loading={form.busy} problem={password.problem}>
          Crear cuenta
        </Button>
      </form>
    </AccessPage>
  )
}
