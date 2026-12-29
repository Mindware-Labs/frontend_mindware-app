import { useState } from 'react'
import { Link } from 'react-router'
import { Button, Notice, PasswordField, TextField } from '../../ui'
import { api } from '../api'
import { useSubmit } from '../hooks'
import { useSession } from '../session'
import css from './Access.module.css'
import { AccessPage } from './AccessPage'
import { CheckedLink } from './links'

export const passwordHint = 'Mínimo 12 caracteres. Cuatro palabras sin relación funcionan bien.'

export function Forgot() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const form = useSubmit(async () => {
    await api('POST', '/password/forgot', { email })
    setSent(true)
  })
  if (sent) {
    return (
      <AccessPage
        title="Revisa tu correo"
        intro={`Si ${email.trim()} tiene una cuenta, le llegará un enlace para crear otra contraseña. Dura 30 minutos.`}
      >
        <Link to="/entrar">Volver a la entrada</Link>
      </AccessPage>
    )
  }
  return (
    <AccessPage title="Recuperar contraseña" intro="Te enviaremos un enlace para crear otra.">
      <form className={css.form} noValidate onSubmit={form.submit}>
        <TextField
          label="Correo"
          type="email"
          autoComplete="username"
          autoFocus
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={form.of('email')}
        />
        {form.general && <Notice tone="danger" title={form.general} />}
        <Button type="submit" variant="primary" loading={form.busy}>
          Enviar enlace
        </Button>
        <Link to="/entrar">Volver a la entrada</Link>
      </form>
    </AccessPage>
  )
}

export const Reset = () => (
  <CheckedLink
    path="/password/check"
    help={
      <>
        Dura 30 minutos y sirve una sola vez. <Link to="/recuperar">Pide otro</Link>.
      </>
    }
  >
    {(_, token) => <NewPassword token={token} />}
  </CheckedLink>
)

function NewPassword({ token }: { token: string }) {
  const { refresh } = useSession()
  const [password, setPassword] = useState('')
  const [done, setDone] = useState(false)
  const form = useSubmit(async () => {
    await api('POST', '/password/reset', { token, password })
    setDone(true)
    await refresh()
  })
  if (done) {
    return (
      <AccessPage title="Contraseña creada" intro="Cerramos tus sesiones abiertas. Entra con la contraseña nueva.">
        <Link to="/entrar">Entrar</Link>
      </AccessPage>
    )
  }
  return (
    <AccessPage title="Crea tu contraseña nueva">
      <form className={css.form} noValidate onSubmit={form.submit}>
        <PasswordField
          label="Contraseña nueva"
          hint={passwordHint}
          autoComplete="new-password"
          autoFocus
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={form.of('password')}
        />
        {form.general && <Notice tone="danger" title={form.general} />}
        <Button type="submit" variant="primary" loading={form.busy}>
          Guardar contraseña
        </Button>
      </form>
    </AccessPage>
  )
}
