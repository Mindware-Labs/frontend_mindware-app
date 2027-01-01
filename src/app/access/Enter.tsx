import { Building2 } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useLocation } from 'react-router'
import { Button, CodeField, Notice, PasswordField, TextField } from '../../ui'
import { api, ApiError } from '../api'
import { useSubmit } from '../hooks'
import { useSession, type SessionStatus } from '../session'
import css from './Access.module.css'
import { AccessPage } from './AccessPage'
import { FirstAccount } from './FirstAccount'
import { PassLink } from './passage'
import { EnrollForm, RecoveryCodes, type Enrollment } from './TwoFactor'

/** Contraseña, segundo paso y, la primera vez, configurar el teléfono. */
export function Enter() {
  const { status, setStatus, refresh } = useSession()
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/'
  const [notice, setNotice] = useState<string>()
  const [codes, setCodes] = useState<string[]>()

  /** Si entre un paso y otro pasó demasiado tiempo, se vuelve a la contraseña. */
  const guarded = async <T,>(task: Promise<T>) => {
    try {
      return await task
    } catch (problem) {
      if (problem instanceof ApiError && problem.status === 401) {
        setNotice(problem.message)
        setStatus({ step: 'password' })
      }
      throw problem
    }
  }

  const restart = async () => {
    await api('DELETE', '/session').catch(() => {})
    await refresh()
  }

  if (codes) {
    return (
      <AccessPage title="Tus códigos de recuperación">
        <RecoveryCodes
          codes={codes}
          onDone={async () => {
            await refresh()
            setCodes(undefined)
          }}
        />
      </AccessPage>
    )
  }

  switch (status?.step) {
    case 'ready':
      return <Navigate to={from} replace />
    case 'first':
      return <FirstAccount onDone={setStatus} />
    case 'code':
      return (
        <CodeStep
          onSend={async (code) => setStatus(await guarded(api<SessionStatus>('POST', '/session/code', { code })))}
          onRestart={restart}
        />
      )
    case 'setup':
      return (
        <SetupStep
          onStart={() => guarded(api<Enrollment>('POST', '/session/setup'))}
          onConfirm={async (code) => {
            const done = await guarded(api<{ recoveryCodes: string[] }>('POST', '/session/setup/confirm', { code }))
            setCodes(done.recoveryCodes)
          }}
          onRestart={restart}
        />
      )
    default:
      return (
        <PasswordStep
          notice={notice ?? (status?.step === 'password' && status.ended ? 'Tu sesión terminó. Entra otra vez.' : undefined)}
          onEnter={(next) => {
            setNotice(undefined)
            setStatus(next)
          }}
        />
      )
  }
}

export const looksLikeEmail = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text.trim())

function PasswordStep({ notice, onEnter }: { notice?: string; onEnter: (status: SessionStatus) => void }) {
  // El correo va y vuelve con la persona si pasa por «Recuperar contraseña».
  const state = useLocation().state as { from?: string; email?: string } | null
  const [email, setEmail] = useState(state?.email ?? '')
  // Si el correo ya viene escrito, falta la contraseña.
  const known = looksLikeEmail(state?.email ?? '')
  const [password, setPassword] = useState('')
  const [visited, setVisited] = useState(false)
  const [sent, setSent] = useState('')
  const typed = `${email}\n${password}`
  const form = useSubmit(async () => {
    setSent(typed)
    onEnter(await api('POST', '/session', { email, password }))
  })
  // Lo que falló deja de mostrarse en cuanto se corrige. En el botón solo caben frases cortas.
  const failed = sent === typed ? form.general : undefined
  const short = failed !== undefined && failed.length <= 48
  const wrong = visited && email !== '' && !looksLikeEmail(email)
  return (
    <AccessPage
      title="Iniciar sesión"
      intro="Publicaciones de @labsmindware"
      settle={failed !== undefined}
      note={
        <>
          <div>
            <span>
              <Building2 size={16} aria-hidden />
            </span>
            <p>
              <strong>Herramienta de uso interno</strong>
              Exclusiva para el equipo de Mindware Labs
            </p>
          </div>
          <p>
            ¿Aún no tienes acceso? <strong>Pide una invitación al equipo.</strong>
          </p>
        </>
      }
    >
      <form className={css.form} noValidate onSubmit={form.submit}>
        {notice && <Notice title={notice} />}
        <TextField
          label="Correo"
          type="email"
          placeholder="nombre@mindwarelabs.net"
          autoComplete="username"
          autoFocus={!known}
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          onBlur={() => setVisited(true)}
          valid={visited && looksLikeEmail(email)}
          error={form.of('email') ?? (wrong ? 'Escribe un correo completo, como nombre@empresa.com.' : undefined)}
        />
        <PasswordField
          label="Contraseña"
          placeholder="••••••••"
          autoComplete="current-password"
          autoFocus={known}
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <PassLink to="/recuperar" way="forward" state={{ ...state, email }} className={css.forgot}>
          ¿Olvidaste tu contraseña?
        </PassLink>
        {failed && !short && <Notice tone="danger" title={failed} />}
        <Button type="submit" variant="primary" loading={form.busy} problem={short ? failed : undefined}>
          Iniciar sesión
        </Button>
        <p role="alert" className="sr-only">
          {short && failed}
        </p>
      </form>
    </AccessPage>
  )
}

function CodeStep({ onSend, onRestart }: { onSend: (code: string) => Promise<void>; onRestart: () => void }) {
  const [recovery, setRecovery] = useState(false)
  const [code, setCode] = useState('')
  const form = useSubmit(() => onSend(code))
  return (
    <AccessPage
      title="Verificación en dos pasos"
      intro={recovery ? 'Escribe uno de los códigos que guardaste.' : 'Escribe el código que muestra tu app de códigos.'}
    >
      <form className={css.form} noValidate onSubmit={form.submit}>
        {recovery ? (
          <TextField
            key="recovery"
            label="Código de recuperación"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            autoFocus
            value={code}
            onChange={(event) => setCode(event.target.value)}
            error={form.of('code')}
          />
        ) : (
          <CodeField key="phone" label="Código" autoFocus value={code} onChange={setCode} error={form.of('code')} />
        )}
        {form.general && <Notice tone="danger" title={form.general} />}
        <Button type="submit" variant="primary" loading={form.busy}>
          Entrar
        </Button>
        <div className={css.actions}>
          <Button
            variant="ghost"
            onClick={() => {
              setRecovery(!recovery)
              setCode('')
            }}
          >
            {recovery ? 'Usar el teléfono' : 'No tengo el teléfono'}
          </Button>
          <Button variant="ghost" onClick={onRestart}>
            Usar otra cuenta
          </Button>
        </div>
      </form>
    </AccessPage>
  )
}

function SetupStep({
  onStart,
  onConfirm,
  onRestart,
}: {
  onStart: () => Promise<Enrollment>
  onConfirm: (code: string) => Promise<void>
  onRestart: () => void
}) {
  const [enrollment, setEnrollment] = useState<Enrollment>()
  const form = useSubmit(async () => setEnrollment(await onStart()))
  return (
    <AccessPage
      title="Protege tu cuenta"
      intro="Además de la contraseña, te pediremos un código que solo tú tienes en el teléfono."
    >
      {enrollment ? (
        <EnrollForm enrollment={enrollment} onConfirm={onConfirm} />
      ) : (
        <form className={css.form} onSubmit={form.submit}>
          <p>Necesitas una app de códigos, como Google Authenticator o Microsoft Authenticator. Instálala antes de seguir.</p>
          {form.general && <Notice tone="danger" title={form.general} />}
          <Button type="submit" variant="primary" loading={form.busy}>
            Ya la tengo
          </Button>
          <div className={css.actions}>
            <Button variant="ghost" onClick={onRestart}>
              Usar otra cuenta
            </Button>
          </div>
        </form>
      )}
    </AccessPage>
  )
}
