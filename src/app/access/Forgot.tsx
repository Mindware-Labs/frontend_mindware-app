import { KeyRound, LogIn } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { Button, Notice, SuccessSeal, TextField } from '../../ui'
import { api } from '../api'
import { useSubmit } from '../hooks'
import { NewPasswordFields, useNewPassword } from '../NewPassword'
import { useSession } from '../session'
import css from './Access.module.css'
import { AccessPage } from './AccessPage'
import { looksLikeEmail } from './Enter'
import { CheckedLink, useToken } from './links'
import { BackToEnter, pass } from './passage'

export function Forgot() {
  const state = useLocation().state as { from?: string; email?: string } | null
  // Una invitación trae el correo tras la almohadilla, que no llega a los registros del servidor.
  const invited = useToken()
  const [email, setEmail] = useState(state?.email ?? invited)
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
        intro={`Si ${email.trim()} tiene una cuenta, le llegará un enlace para crear su contraseña. Dura 30 minutos.`}
        note={<BackToEnter state={{ ...state, email }} />}
      />
    )
  }
  return (
    <AccessPage
      title={invited ? 'Crea tu contraseña' : 'Recuperar contraseña'}
      intro={invited ? 'Te enviaremos un enlace para crearla y entrar.' : 'Te enviaremos un enlace para crear otra.'}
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

/** `first`: la primera de alguien invitado. */
type Account = { email: string; first: boolean }

export const Reset = () => (
  <CheckedLink<Account>
    path="/password/check"
    help={
      <>
        Dura 30 minutos y sirve una sola vez. <Link to="/recuperar">Pide otro</Link>.
      </>
    }
  >
    {(account, token) => <NewPassword {...account} token={token} />}
  </CheckedLink>
)

function NewPassword({ email, first, token }: Account & { token: string }) {
  const { refresh } = useSession()
  const password = useNewPassword()
  const [done, setDone] = useState(false)
  const form = useSubmit(async () => {
    password.check()
    await api('POST', '/password/reset', { token, password: password.value })
    await refresh()
    pass('forward', () => setDone(true))
  })
  if (done) return <Done email={email} first={first} />
  return (
    <AccessPage title={first ? 'Crea tu contraseña' : 'Contraseña nueva'} intro={`Para la cuenta ${email}`} note={<BackToEnter />}>
      <form className={css.form} noValidate onSubmit={form.submit}>
        {/* Para que el gestor de contraseñas sepa de qué cuenta es. */}
        <TextField label="Correo" type="email" autoComplete="username" value={email} readOnly />
        <NewPasswordFields form={password} errorOf={form.of} autoFocus />
        {form.general && <Notice tone="danger" title={form.general} />}
        <Button type="submit" variant="primary" loading={form.busy} problem={password.problem}>
          Guardar contraseña
        </Button>
      </form>
    </AccessPage>
  )
}

/** Confirma y lleva sola a la entrada, con el correo ya escrito. */
function Done({ email, first }: Account) {
  const navigate = useNavigate()
  const [seconds, setSeconds] = useState(5)
  const enter = () => pass('back', () => void navigate('/entrar', { replace: true, state: { email } }))
  const latest = useRef(enter)
  latest.current = enter
  useEffect(() => {
    if (seconds === 0) return latest.current()
    const timer = setTimeout(() => setSeconds(seconds - 1), 1000)
    return () => clearTimeout(timer)
  }, [seconds])
  return (
    <AccessPage
      title={first ? 'Tu cuenta está lista' : 'Contraseña actualizada'}
      intro={first ? 'Entra con tu correo y la contraseña que acabas de crear.' : 'Cerramos tus sesiones abiertas. Entra con la nueva.'}
    >
      <SuccessSeal icon={KeyRound} />
      <p className={css.count} aria-hidden>
        Te llevamos al inicio de sesión en <strong>{seconds}</strong> {seconds === 1 ? 'segundo' : 'segundos'}
      </p>
      <p className="sr-only">Te llevamos al inicio de sesión en unos segundos.</p>
      <Button variant="primary" icon={LogIn} className={css.wide} onClick={enter}>
        Iniciar sesión
      </Button>
    </AccessPage>
  )
}
