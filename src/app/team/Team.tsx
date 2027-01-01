import {
  CircleCheck,
  CircleOff,
  KeyRound,
  MailCheck,
  RotateCcw,
  Send,
  ShieldAlert,
  Smartphone,
  UserPlus,
  UserX,
  Users,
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
  Segmented,
  Slide,
  Table,
  useToast,
  type Column,
} from '../../ui'
import { api, ApiError } from '../api'
import { showAgo, showMoment } from '../dates'
import { useDialog, useLoad } from '../hooks'
import { PageHeader } from '../PageHeader'
import { PasswordModal } from '../PasswordModal'
import { usePerson, useSession } from '../session'
import { photoUrl } from '../server'
import { useFilters } from '../useFilters'
import { InviteModal } from './InviteModal'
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
/** Ya tiene cuenta, pero todavía no ha creado su contraseña. */
type Invitation = { id: string; name: string; email: string; invitedBy: string; invitedAt: string }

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
  const { values, update } = useFilters(['ver'] as const)
  const view = values.ver === 'invitaciones' ? 'invitaciones' : 'personas'
  // Hacia dónde se cambió de pestaña, para que el contenido entre por ese lado.
  const [turn, setTurn] = useState(0)
  const show = (next: 'personas' | 'invitaciones') => {
    setTurn(next === 'invitaciones' ? 1 : -1)
    update({ ver: next === 'personas' ? '' : next })
  }

  const resend = async (invitation: Invitation) => {
    try {
      await api('POST', `/team/invitations/${invitation.id}/resend`)
      toast({ title: 'Invitación reenviada', detail: `A ${invitation.email}.` })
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
          <Avatar name={member.name} photo={photoUrl(member.photo)} />
          <div>
            <strong>{member.name}</strong>
            {member.id === me.id && ' (tú)'}
          </div>
        </div>
      ),
    },
    { id: 'email', header: 'Correo', sort: ({ email }) => email, cell: ({ email }) => email },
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
        tabs={
          data && (
            <Segmented
              label="Qué ver del equipo"
              value={view}
              onChange={show}
              options={[
                { value: 'personas', label: 'Personas', icon: Users, count: data.members.length },
                { value: 'invitaciones', label: 'Invitaciones pendientes', icon: MailCheck, count: data.invitations.length },
              ]}
            />
          )
        }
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
        <Slide view={view} turn={turn}>
          {view === 'personas' ? (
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
          ) : (
            <Table
              caption="Invitaciones pendientes"
              noun={['invitación', 'invitaciones']}
              columns={invitationColumns}
              rows={data?.invitations ?? []}
              loading={!data}
              getId={(invitation) => invitation.id}
              rowLabel={(invitation) => invitation.name}
              empty={
                <EmptyState icon={MailCheck} title="No hay invitaciones pendientes">
                  Aquí verás a quien invites hasta que cree su contraseña, y podrás reenviar o cancelar su invitación.
                </EmptyState>
              }
              rowActions={(invitation) => (
                <RowActions
                  label={`Acciones de ${invitation.name}`}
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
          )}
        </Slide>
      )}

      <InviteModal
        key={`invite-${inviting.key}`}
        open={inviting.open}
        onClose={inviting.close}
        known={[...(data?.members ?? []), ...(data?.invitations ?? [])].map(({ email }) => email)}
        onDone={async (name) => {
          inviting.close()
          toast({ title: 'Invitación enviada', detail: `${name} recibirá un correo para crear su contraseña.` })
          show('invitaciones')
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
        description={`Se borrará la cuenta de ${cancelling.value?.name} y no podrá entrar. Puedes invitar otra vez a ${cancelling.value?.email} cuando quieras.`}
        confirmLabel="Cancelar invitación"
        onConfirm={() => cancelling.value && void cancel(cancelling.value)}
      />
    </>
  )
}

const invitationColumns: Column<Invitation>[] = [
  {
    id: 'name',
    header: 'Persona',
    sort: ({ name }) => name,
    cell: ({ name }) => (
      <div className={css.person}>
        <Avatar name={name} />
        <strong>{name}</strong>
      </div>
    ),
  },
  { id: 'email', header: 'Correo', sort: ({ email }) => email, cell: ({ email }) => email },
  { id: 'state', header: 'Estado', cell: () => <Badge tone="warn" icon={KeyRound}>Falta su contraseña</Badge> },
  { id: 'by', header: 'Invitó', sort: ({ invitedBy }) => invitedBy, cell: ({ invitedBy }) => invitedBy },
  {
    id: 'sent',
    header: 'Último envío',
    sort: ({ invitedAt }) => invitedAt,
    cell: ({ invitedAt }) => <time dateTime={invitedAt} title={showMoment(invitedAt)}>{showAgo(invitedAt)}</time>,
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
