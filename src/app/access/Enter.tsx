import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { Button, CodeField, Notice, PasswordField, TextField } from '../../ui'
import { api, ApiError } from '../api'
import { useSubmit } from '../hooks'
import { useSession, type SessionStatus } from '../session'
import css from './Access.module.css'
import { AccessPage } from './AccessPage'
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

function PasswordStep({ notice, onEnter }: { notice?: string; onEnter: (status: SessionStatus) => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const form = useSubmit(async () => onEnter(await api('POST', '/session', { email, password })))
  return (
    <AccessPage title="Entrar">
      <form className={css.form} noValidate onSubmit={form.submit}>
        {notice && <Notice title={notice} />}
        <TextField
          label="Correo"
          type="email"
          autoComplete="username"
          autoFocus
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={form.of('email')}
        />
        <PasswordField
          label="Contraseña"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        {form.general && <Notice tone="danger" title={form.general} />}
        <Button type="submit" variant="primary" loading={form.busy}>
          Continuar
        </Button>
        <Link to="/recuperar">Olvidé mi contraseña</Link>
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
