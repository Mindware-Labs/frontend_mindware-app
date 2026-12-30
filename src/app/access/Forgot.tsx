import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { Button, Notice, PasswordField, TextField } from '../../ui'
import { api } from '../api'
import { useSubmit } from '../hooks'
import { useSession } from '../session'
import css from './Access.module.css'
import { AccessPage } from './AccessPage'
import { looksLikeEmail } from './Enter'
import { CheckedLink } from './links'
import { BackToEnter, pass } from './passage'

export const passwordHint = 'Mínimo 12 caracteres. Cuatro palabras sin relación funcionan bien.'

export function Forgot() {
  const state = useLocation().state as { from?: string; email?: string } | null
  const [email, setEmail] = useState(state?.email ?? '')
  const [visited, setVisited] = useState(false)
  const [sent, setSent] = useState(false)
  const form = useSubmit(async () => {
    await api('POST', '/password/forgot', { email })
    pass('forward', () => setSent(true))
  })
  if (sent) {
    return (
      <AccessPage
        title="Revisa tu correo"
        intro={`Si ${email.trim()} tiene una cuenta, le llegará un enlace para crear otra contraseña. Dura 30 minutos.`}
        note={<BackToEnter state={{ ...state, email }} />}
      />
    )
  }
  return (
    <AccessPage
      title="Recuperar contraseña"
      intro="Te enviaremos un enlace para crear otra."
      note={<BackToEnter state={{ ...state, email }} />}
    >
      <form className={css.form} noValidate onSubmit={form.submit}>
        <TextField
          label="Correo"
          type="email"
          placeholder="nombre@mindwarelabs.net"
          autoComplete="username"
          autoFocus
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          onBlur={() => setVisited(true)}
          valid={visited && looksLikeEmail(email)}
          error={form.of('email')}
        />
        {form.general && <Notice tone="danger" title={form.general} />}
        <Button type="submit" variant="primary" loading={form.busy}>
          Enviar enlace
        </Button>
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
