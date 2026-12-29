import { CircleCheck, Mail, MonitorSmartphone, Trash2, Upload } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import {
  Avatar,
  Badge,
  Button,
  Details,
  FileButton,
  Modal,
  Notice,
  Panel,
  PasswordField,
  Skeleton,
  TextField,
  useToast,
} from '../../ui'
import { passwordHint } from '../access/Forgot'
import { EnrollForm, RecoveryCodes, type Enrollment } from '../access/TwoFactor'
import { api, ApiError } from '../api'
import { showMoment } from '../dates'
import { useDialog, useLoad, useSubmit } from '../hooks'
import { PageHeader } from '../PageHeader'
import { PasswordModal } from '../PasswordModal'
import { usePerson, useSession } from '../session'
import css from './Profile.module.css'

type OpenSession = { id: string; device: string; createdAt: string; lastUsedAt: string; current: boolean }
type ProfileData = { pendingEmail: string | null; recoveryCodes: number; sessions: OpenSession[] }

const MAX_PHOTO = 5 * 1024 * 1024

export function Profile() {
  const { data, error, reload } = useLoad(() => api<ProfileData>('GET', '/profile'))
  return (
    <>
      <PageHeader title="Mi perfil" />
      {error && (
        <Notice tone="danger" title={error.message} action={<Button size="sm" onClick={reload}>Reintentar</Button>} />
      )}
      <Identity />
      <EmailPanel pending={data?.pendingEmail} reload={reload} />
      <Security left={data?.recoveryCodes} reload={reload} />
      <Sessions sessions={data?.sessions} reload={reload} />
    </>
  )
}

/** Acción de un solo clic: muestra el giro y avisa de cómo terminó. */
function useAction() {
  const toast = useToast()
  const [running, setRunning] = useState<string>()
  const run = async (name: string, task: () => Promise<unknown>, done: string) => {
    setRunning(name)
    try {
      await task()
      toast({ title: done })
    } catch (problem) {
      if (!(problem instanceof ApiError)) throw problem
      toast({ tone: 'danger', title: problem.message })
    } finally {
      setRunning(undefined)
    }
  }
  return { running, run }
}

function Identity() {
  const me = usePerson()
  const { refresh } = useSession()
  const toast = useToast()
  const { running, run } = useAction()
  const [name, setName] = useState(me.name)
  const form = useSubmit(async () => {
    await api('PATCH', '/profile', { name })
    await refresh()
    toast({ title: 'Nombre guardado' })
  })

  const upload = (file: File) => {
    if (file.size > MAX_PHOTO) {
      return toast({ tone: 'danger', title: 'La foto pesa más de 5 MB', detail: 'Elige una más pequeña.' })
    }
    void run(
      'upload',
      async () => {
        await api('PUT', '/profile/photo', file)
        await refresh()
      },
      'Foto guardada',
    )
  }

  return (
    <Panel title="Tus datos">
      <div className={css.stack}>
        <div className={css.photo}>
          <Avatar name={me.name} photo={me.photo} size="lg" />
          <div>
            <div className={css.row}>
              <FileButton
                icon={Upload}
                accept="image/jpeg,image/png,image/webp"
                loading={running === 'upload'}
                onPick={upload}
              >
                {me.photo ? 'Cambiar foto' : 'Subir foto'}
              </FileButton>
              {me.photo && (
                <Button
                  variant="ghost"
                  icon={Trash2}
                  loading={running === 'remove'}
                  onClick={() =>
                    run(
                      'remove',
                      async () => {
                        await api('DELETE', '/profile/photo')
                        await refresh()
                      },
                      'Foto quitada',
                    )
                  }
                >
                  Quitar
                </Button>
              )}
            </div>
            <p className={css.muted}>JPG, PNG o WebP de hasta 5 MB.</p>
          </div>
        </div>
        <form className={css.inline} noValidate onSubmit={form.submit}>
          <TextField
            label="Nombre"
            autoComplete="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            error={form.of('name')}
          />
          <Button type="submit" loading={form.busy} disabled={name === me.name}>
            Guardar nombre
          </Button>
        </form>
        {form.general && <Notice tone="danger" title={form.general} />}
      </div>
    </Panel>
  )
}

function EmailPanel({ pending, reload }: { pending?: string | null; reload: () => Promise<void> }) {
  const me = usePerson()
  const toast = useToast()
  const dialog = useDialog<true>()
  const { running, run } = useAction()
  const [email, setEmail] = useState('')
  return (
    <Panel
      title="Correo"
      action={
        <Button
          size="sm"
          onClick={() => {
            setEmail('')
            dialog.show(true)
          }}
        >
          Cambiar correo
        </Button>
      }
    >
      <div className={css.stack}>
        <p className={css.wrap}>{me.email}</p>
        {pending && (
          <Notice title={`Falta confirmar ${pending}`}>
            Abre el enlace que enviamos a ese correo. Hasta entonces sigues entrando con el actual.
          </Notice>
        )}
        {pending && (
          <div className={css.row}>
            <Button
              size="sm"
              icon={Mail}
              loading={running === 'resend'}
              onClick={() => run('resend', () => api('POST', '/profile/email/resend'), 'Enlace reenviado')}
            >
              Reenviar enlace
            </Button>
            <Button
              size="sm"
              variant="ghost"
              loading={running === 'cancel'}
              onClick={() =>
                run('cancel', () => api('DELETE', '/profile/email').finally(reload), 'Cambio de correo cancelado')
              }
            >
              Cancelar el cambio
            </Button>
          </div>
        )}
      </div>
      <PasswordModal
        key={dialog.key}
        open={dialog.open}
        onClose={dialog.close}
        title="Cambiar correo"
        description="Enviaremos un enlace al correo nuevo. El cambio se hace cuando lo confirmes."
        confirmLabel="Enviar enlace"
        onConfirm={async (password) => {
          await api('POST', '/profile/email', { email, password })
          dialog.close()
          toast({ title: 'Enlace enviado', detail: `Revisa ${email.trim()}.` })
          await reload()
        }}
      >
        {(errorOf) => (
          <TextField
            label="Correo nuevo"
            type="email"
            autoComplete="off"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            error={errorOf('email')}
          />
        )}
      </PasswordModal>
    </Panel>
  )
}

function Security({ left, reload }: { left?: number; reload: () => Promise<void> }) {
  const toast = useToast()
  const passwordDialog = useDialog<true>()
  const phoneDialog = useDialog<true>()
  const codesDialog = useDialog<true>()
  // Tras confirmar la contraseña, el resto ocurre en una ventana aparte.
  const [enrollment, setEnrollment] = useState<Enrollment>()
  const [codes, setCodes] = useState<string[]>()
  const [newPassword, setNewPassword] = useState('')

  const row = (value: ReactNode, action: ReactNode) => (
    <div className={css.setting}>
      <span>{value}</span>
      {action}
    </div>
  )

  return (
    <Panel title="Seguridad">
      <Details
        items={[
          {
            label: 'Contraseña',
            value: row(
              '••••••••••••',
              <Button
                size="sm"
                onClick={() => {
                  setNewPassword('')
                  passwordDialog.show(true)
                }}
              >
                Cambiar contraseña
              </Button>,
            ),
          },
          {
            label: 'Dos pasos',
            value: row(
              <Badge tone="ok" icon={CircleCheck}>Activos</Badge>,
              <Button size="sm" onClick={() => phoneDialog.show(true)}>
                Cambiar de teléfono
              </Button>,
            ),
          },
          {
            label: 'Códigos de recuperación',
            value: row(
              left === undefined ? <Skeleton width="5rem" /> : left === 1 ? 'Queda 1' : `Quedan ${left}`,
              <Button size="sm" onClick={() => codesDialog.show(true)}>
                Crear códigos nuevos
              </Button>,
            ),
          },
        ]}
      />

      <PasswordModal
        key={`password-${passwordDialog.key}`}
        open={passwordDialog.open}
        onClose={passwordDialog.close}
        title="Cambiar contraseña"
        description="Se cerrarán tus otras sesiones."
        confirmLabel="Guardar contraseña"
        onConfirm={async (password) => {
          await api('POST', '/profile/password', { password, newPassword })
          passwordDialog.close()
          toast({ title: 'Contraseña guardada' })
          await reload()
        }}
      >
        {(errorOf) => (
          <PasswordField
            label="Contraseña nueva"
            hint={passwordHint}
            autoComplete="new-password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            error={errorOf('newPassword')}
          />
        )}
      </PasswordModal>

      <PasswordModal
        key={`phone-${phoneDialog.key}`}
        open={phoneDialog.open}
        onClose={phoneDialog.close}
        title="Cambiar de teléfono"
        description="El actual sigue sirviendo hasta que confirmes el nuevo."
        confirmLabel="Continuar"
        onConfirm={async (password) => {
          setEnrollment(await api<Enrollment>('POST', '/profile/two-factor', { password }))
          phoneDialog.close()
        }}
      />

      <PasswordModal
        key={`codes-${codesDialog.key}`}
        open={codesDialog.open}
        onClose={codesDialog.close}
        title="Crear códigos nuevos"
        description="Los códigos anteriores dejarán de servir."
        confirmLabel="Crear códigos"
        onConfirm={async (password) => {
          const done = await api<{ recoveryCodes: string[] }>('POST', '/profile/recovery-codes', { password })
          codesDialog.close()
          setCodes(done.recoveryCodes)
          await reload()
        }}
      />

      <Modal
        open={!!enrollment}
        onClose={() => setEnrollment(undefined)}
        title="Configura el teléfono nuevo"
        footer={<Button onClick={() => setEnrollment(undefined)}>Cancelar</Button>}
      >
        {enrollment && (
          <EnrollForm
            enrollment={enrollment}
            onConfirm={async (code) => {
              const done = await api<{ recoveryCodes: string[] }>('POST', '/profile/two-factor/confirm', { code })
              setEnrollment(undefined)
              setCodes(done.recoveryCodes)
              await reload()
            }}
          />
        )}
      </Modal>

      <Modal
        open={!!codes}
        // Se cierra solo con su botón: no se vuelven a mostrar.
        busy
        onClose={() => {}}
        title="Tus códigos de recuperación"
      >
        {codes && <RecoveryCodes codes={codes} onDone={() => setCodes(undefined)} />}
      </Modal>
    </Panel>
  )
}

function Sessions({ sessions, reload }: { sessions?: OpenSession[]; reload: () => Promise<void> }) {
  const { running, run } = useAction()
  return (
    <Panel
      title="Sesiones abiertas"
      action={
        sessions &&
        sessions.length > 1 && (
          <Button
            size="sm"
            loading={running === 'all'}
            onClick={() => run('all', () => api('DELETE', '/profile/sessions').finally(reload), 'Las demás sesiones se cerraron')}
          >
            Cerrar las demás
          </Button>
        )
      }
    >
      {!sessions ? (
        <Skeleton width="70%" />
      ) : (
        <ul className={css.sessions}>
          {sessions.map((session) => (
            <li key={session.id}>
              <MonitorSmartphone size={18} aria-hidden />
              <div>
                <strong>{session.device}</strong>
                <p className={css.muted}>
                  Último uso: {showMoment(session.lastUsedAt)}
                </p>
              </div>
              {session.current ? (
                <Badge tone="accent">Esta sesión</Badge>
              ) : (
                <Button
                  size="sm"
                  loading={running === session.id}
                  onClick={() =>
                    run(
                      session.id,
                      () => api('DELETE', `/profile/sessions/${session.id}`).finally(reload),
                      'Sesión cerrada',
                    )
                  }
                >
                  Cerrar
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}
