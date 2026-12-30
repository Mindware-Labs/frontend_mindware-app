import {
  CircleAlert,
  CircleCheck,
  CircleOff,
  Clock,
  RotateCcw,
  Send,
  ShieldAlert,
  Smartphone,
  UserPlus,
  UserX,
  X,
} from 'lucide-react'
import { useState } from 'react'
import {
  Avatar,
  Badge,
  Button,
  ConfirmModal,
  EmptyState,
  Modal,
  Notice,
  RowActions,
  Table,
  TextField,
  useToast,
  type Column,
} from '../../ui'
import { api, ApiError } from '../api'
import { showMoment } from '../dates'
import { useDialog, useLoad } from '../hooks'
import { PageHeader } from '../PageHeader'
import { PasswordModal } from '../PasswordModal'
import { usePerson, useSession } from '../session'
import css from './Team.module.css'

type Member = {
  id: string
  name: string
  email: string
  photo: string | null
  active: boolean
  /** Nulo si la app no pide los dos pasos. */
  twoFactor: boolean | null
  lastSeenAt: string | null
}
type Invitation = { id: string; email: string; invitedBy: string; expiresAt: string }

type Action = 'deactivate' | 'reactivate' | 'two-factor/reset'

export function Team() {
  const me = usePerson()
  const { setStatus } = useSession()
  const toast = useToast()
  const { data, error, reload } = useLoad(() =>
    api<{ members: Member[]; invitations: Invitation[] }>('GET', '/team'),
  )
  const inviting = useDialog<true>()
  const acting = useDialog<{ action: Action; member: Member }>()
  const cancelling = useDialog<Invitation>()
  const [busy, setBusy] = useState(false)

  const resend = async (invitation: Invitation) => {
    try {
      await api('POST', `/team/invitations/${invitation.id}/resend`)
      toast({ title: 'Invitación reenviada', detail: 'El enlace anterior ya no sirve.' })
    } catch (problem) {
      toast({ tone: 'danger', title: (problem as ApiError).message })
    }
    await reload()
  }

  const cancel = async (invitation: Invitation) => {
    setBusy(true)
    try {
      await api('DELETE', `/team/invitations/${invitation.id}`)
      toast({ title: 'Invitación cancelada' })
    } catch (problem) {
      toast({ tone: 'danger', title: (problem as ApiError).message })
    }
    setBusy(false)
    cancelling.close()
    await reload()
  }

  const onlyOne = data?.members.filter((member) => member.active).length === 1

  const columns: Column<Member>[] = [
    {
      id: 'name',
      header: 'Persona',
      sort: (member) => member.name,
      cell: (member) => (
        <div className={css.person}>
          <Avatar name={member.name} photo={member.photo} />
          <div>
            <strong>{member.name}</strong>
            {member.id === me.id && ' (tú)'}
            <span>{member.email}</span>
          </div>
        </div>
      ),
    },
    {
      id: 'state',
      header: 'Estado',
      cell: (member) =>
        !member.active ? (
          <Badge icon={CircleOff}>Desactivada</Badge>
        ) : member.twoFactor !== false ? (
          <Badge tone="ok" icon={CircleCheck}>Activa</Badge>
        ) : (
          <Badge tone="warn" icon={ShieldAlert}>Sin dos pasos</Badge>
        ),
    },
    {
      id: 'seen',
      header: 'Último acceso',
      sort: (member) => member.lastSeenAt ?? '',
      cell: (member) => (member.lastSeenAt ? showMoment(member.lastSeenAt) : 'Nunca'),
    },
  ]

  return (
    <>
      <PageHeader
        title="Equipo"
        summary={data && `${data.members.filter(({ active }) => active).length} con acceso`}
        action={
          <Button variant="primary" icon={UserPlus} onClick={() => inviting.show(true)}>
            Invitar persona
          </Button>
        }
      />

      {error && (
        <Notice tone="danger" title={error.message} action={<Button size="sm" onClick={reload}>Reintentar</Button>} />
      )}

      {(data || !error) && (
        <Table
          caption="Personas del equipo"
          noun={['persona', 'personas']}
          columns={columns}
          rows={data?.members ?? []}
          loading={!data}
          getId={(member) => member.id}
          rowLabel={(member) => member.name}
          empty={null}
          rowActions={(member) => (
            <RowActions
              label={`Acciones de ${member.name}`}
              items={
                member.active
                  ? [
                      ...(member.twoFactor && member.id !== me.id
                        ? [
                            {
                              label: 'Reiniciar dos pasos',
                              icon: Smartphone,
                              onSelect: () => acting.show({ action: 'two-factor/reset' as const, member }),
                            },
                          ]
                        : []),
                      {
                        label: 'Desactivar cuenta',
                        icon: UserX,
                        danger: true,
                        onSelect: () => acting.show({ action: 'deactivate', member }),
                      },
                    ]
                  : [
                      {
                        label: 'Reactivar cuenta',
                        icon: RotateCcw,
                        onSelect: () => acting.show({ action: 'reactivate', member }),
                      },
                    ]
              }
            />
          )}
        />
      )}

      {data && (
        <section className={css.section}>
          <h2>Invitaciones pendientes</h2>
          <Table
            caption="Invitaciones pendientes"
            noun={['invitación', 'invitaciones']}
            columns={invitationColumns}
            rows={data.invitations}
            getId={(invitation) => invitation.id}
            rowLabel={(invitation) => invitation.email}
            empty={
              <EmptyState icon={Send} title="Nadie está pendiente de aceptar">
                Cuando invites a alguien, aquí podrás reenviar o cancelar su invitación.
              </EmptyState>
            }
            rowActions={(invitation) => (
              <RowActions
                label={`Acciones de ${invitation.email}`}
                items={[
                  { label: 'Reenviar', icon: Send, onSelect: () => void resend(invitation) },
                  {
                    label: 'Cancelar invitación',
                    icon: X,
                    danger: true,
                    onSelect: () => cancelling.show(invitation),
                  },
                ]}
              />
            )}
          />
        </section>
      )}

      <InviteModal
        key={`invite-${inviting.key}`}
        open={inviting.open}
        onClose={inviting.close}
        onDone={async (email) => {
          inviting.close()
          toast({ title: 'Invitación enviada', detail: `${email} tiene 48 horas para aceptarla.` })
          await reload()
        }}
      />

      {acting.value &&
        (acting.value.action === 'deactivate' && onlyOne ? (
          <Modal
            key={`act-${acting.key}`}
            open={acting.open}
            onClose={acting.close}
            size="sm"
            eyebrow="Equipo"
            title="Esta es la única cuenta activa"
            description="Si la desactivas, nadie podría entrar. Invita o reactiva a otra persona antes."
            footer={<Button onClick={acting.close}>Entendido</Button>}
          />
        ) : (
          <PasswordModal
            key={`act-${acting.key}`}
            open={acting.open}
            onClose={acting.close}
            eyebrow="Equipo"
            {...actionText(acting.value.action, acting.value.member, me.id)}
            onConfirm={async (password) => {
              const { action, member } = acting.value!
              await api('POST', `/team/${member.id}/${action}`, { password })
              acting.close()
              toast({ title: actionText(action, member, me.id).done })
              if (action === 'deactivate' && member.id === me.id) setStatus({ step: 'password' })
              else await reload()
            }}
          />
        ))}

      <ConfirmModal
        open={cancelling.open}
        onClose={cancelling.close}
        busy={busy}
        eyebrow="Equipo"
        title="¿Cancelar la invitación?"
        description={`El enlace enviado a ${cancelling.value?.email} dejará de servir.`}
        confirmLabel="Cancelar invitación"
        onConfirm={() => cancelling.value && void cancel(cancelling.value)}
      />
    </>
  )
}

const invitationColumns: Column<Invitation>[] = [
  { id: 'email', header: 'Correo', sort: (item) => item.email, cell: (item) => item.email },
  { id: 'by', header: 'Invitó', sort: (item) => item.invitedBy, cell: (item) => item.invitedBy },
  {
    id: 'expires',
    header: 'Vence',
    sort: (item) => item.expiresAt,
    cell: (item) =>
      new Date(item.expiresAt) > new Date() ? (
        <Badge icon={Clock}>{showMoment(item.expiresAt)}</Badge>
      ) : (
        <Badge tone="danger" icon={CircleAlert}>Venció: reenvíala</Badge>
      ),
  },
]

function actionText(action: Action, member: Member, me: string) {
  const { name } = member
  switch (action) {
    case 'deactivate':
      return {
        title: member.id === me ? '¿Desactivar tu cuenta?' : `¿Desactivar la cuenta de ${name}?`,
        description:
          member.id === me
            ? 'Se cerrará tu sesión ahora mismo y solo otra persona del equipo podrá reactivarte.'
            : 'Se cerrarán sus sesiones ahora mismo. Su trabajo y su historial se conservan, y avisaremos al equipo.',
        confirmLabel: 'Desactivar cuenta',
        danger: true,
        done: 'Cuenta desactivada',
      }
    case 'reactivate':
      return {
        title: `¿Reactivar la cuenta de ${name}?`,
        description: 'Podrá entrar con la contraseña que ya tenía. Avisaremos al equipo.',
        confirmLabel: 'Reactivar cuenta',
        done: 'Cuenta reactivada',
      }
    case 'two-factor/reset':
      return {
        title: `¿Reiniciar los dos pasos de ${name}?`,
        description:
          'Úsalo solo si perdió el teléfono y sus códigos, y confírmalo antes con esa persona. Se cerrarán sus sesiones y los configurará de nuevo al entrar.',
        confirmLabel: 'Reiniciar dos pasos',
        danger: true,
        done: 'Dos pasos reiniciados',
      }
  }
}

function InviteModal({
  open,
  onClose,
  onDone,
}: {
  open: boolean
  onClose: () => void
  onDone: (email: string) => Promise<void>
}) {
  const [email, setEmail] = useState('')
  return (
    <PasswordModal
      eyebrow="Equipo"
      open={open}
      onClose={onClose}
      title="Invitar persona"
      description="Tendrá los mismos permisos que el resto: puede aprobar, publicar y gestionar el equipo."
      confirmLabel="Enviar invitación"
      onConfirm={async (password) => {
        await api('POST', '/team/invitations', { email, password })
        await onDone(email.trim())
      }}
    >
      {(errorOf) => (
        <TextField
          label="Correo"
          type="email"
          autoComplete="off"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={errorOf('email')}
        />
      )}
    </PasswordModal>
  )
}
