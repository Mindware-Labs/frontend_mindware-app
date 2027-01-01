import {
  Archive,
  CircleAlert,
  Copy,
  FileText,
  FolderInput,
  Pause,
  Pencil,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import {
  Button,
  ButtonLink,
  ChoiceCards,
  ConfirmModal,
  EmptyState,
  Menu,
  type MenuItem,
  Modal,
  RowActions,
  Skeleton,
  StatusBadge,
  Table,
} from '../../ui'
import { api } from '../api'
import { useDialog, useLoad } from '../hooks'
import { LoadError } from '../LoadError'
import { PageHeader } from '../PageHeader'
import { formatName, newPostUrl, postUrl, type PostSummary } from '../posts/post'
import { PostName, showWhen } from '../posts/PostName'
import { PostPicker } from '../posts/PostPicker'
import { useAction } from '../useAction'
import type { Campaign } from './campaign'
import { CampaignSummary } from './CampaignSummary'
import css from './Campaigns.module.css'

type Loaded = { campaign: Campaign; posts: PostSummary[] }

export function CampaignPage() {
  const { id } = useParams()
  return <Showing key={id} id={id!} />
}

function Showing({ id }: { id: string }) {
  const navigate = useNavigate()
  const { running, run } = useAction()
  const { data, error, reload } = useLoad(() => api<Loaded>('GET', `/campaigns/${id}`))
  const adding = useDialog<true>()
  const pausing = useDialog<true>()
  const closing = useDialog<true>()
  const deleting = useDialog<true>()

  if (error?.status === 404) {
    return (
      <EmptyState icon={CircleAlert} title="Esta campaña ya no existe" action={<ButtonLink to="/campanas">Ver las demás</ButtonLink>}>
        Alguien la eliminó.
      </EmptyState>
    )
  }
  if (error) return <LoadError error={error} retry={reload} />
  if (!data) return <Skeleton height="20rem" />

  const { campaign, posts } = data
  const open = campaign.state !== 'cerrada'
  const act = (name: string, task: () => Promise<unknown>, done: string, close: () => void) =>
    void run(name, () => task().then(reload), done).then((ok) => ok && close())

  const duplicate = () => void navigate(`/campanas/nueva?desde=${id}`)
  // Cerrada ya no se cambia: lo poco que queda va en botones.
  const items: MenuItem[] = [
    { label: 'Editar los datos', icon: Pencil, onSelect: () => void navigate(`/campanas/${id}/editar`) },
    { label: 'Duplicar', icon: Copy, onSelect: duplicate },
    ...(campaign.pausedAt ? [] : [{ label: 'Pausar', icon: Pause, onSelect: () => pausing.show(true) }]),
    { label: 'Cerrar la campaña', icon: Archive, onSelect: () => closing.show(true) },
    ...(campaign.total === 0 ? [{ label: 'Eliminar', icon: Trash2, danger: true, onSelect: () => deleting.show(true) }] : []),
  ]

  return (
    <>
      <PageHeader
        back={{ to: '/campanas', label: 'Campañas' }}
        title={campaign.name}
        action={
          <div className={css.row}>
            {open ? (
              <>
                <ButtonLink to={newPostUrl({ campana: id })} variant="primary" icon={Plus}>
                  Crear publicación
                </ButtonLink>
                {campaign.pausedAt && (
                  <Button
                    icon={Play}
                    loading={running === 'resume'}
                    onClick={() => void run('resume', () => api('POST', `/campaigns/${id}/resume`).then(reload), 'Campaña reanudada')}
                  >
                    Reanudar
                  </Button>
                )}
                <Button icon={FolderInput} onClick={() => adding.show(true)}>
                  Añadir existentes
                </Button>
                <Menu text icon={Pencil} label="Editar" items={items} />
              </>
            ) : (
              <>
                {campaign.total === 0 && (
                  <Button icon={Trash2} onClick={() => deleting.show(true)}>
                    Eliminar
                  </Button>
                )}
                <Button icon={Copy} onClick={duplicate}>
                  Duplicar
                </Button>
              </>
            )}
          </div>
        }
      />
      <CampaignSummary campaign={campaign} posts={posts} />
      <Table
        caption={`Publicaciones de ${campaign.name}`}
        noun={['publicación', 'publicaciones']}
        rows={posts}
        getId={(post) => post.id}
        rowLabel={(post) => post.name}
        onOpen={(post) => void navigate(postUrl(post.id))}
        columns={[
          { id: 'name', header: 'Publicación', sort: (post) => post.name, cell: (post) => <PostName post={post} /> },
          { id: 'status', header: 'Estado', cell: ({ status }) => <StatusBadge status={status} /> },
          { id: 'when', header: 'Fecha', sort: (post) => post.publishedAt ?? post.scheduledAt ?? '9', cell: showWhen },
          { id: 'format', header: 'Formato', cell: ({ format }) => formatName(format) },
        ]}
        rowActions={
          open
            ? (post) => (
                <RowActions
                  label={`Acciones de ${post.name}`}
                  items={[
                    {
                      label: 'Sacar de la campaña',
                      icon: X,
                      danger: true,
                      onSelect: () =>
                        void run(post.id, () => api('DELETE', `/campaigns/${id}/posts/${post.id}`).then(reload), 'Sacada de la campaña'),
                    },
                  ]}
                />
              )
            : undefined
        }
        empty={
          <EmptyState icon={FileText} title="Todavía no tiene publicaciones">
            Crea una o añade las que ya existen.
          </EmptyState>
        }
      />
      <AddPosts key={`a${adding.key}`} id={id} open={adding.open} onClose={adding.close} onDone={reload} />
      <PauseModal
        key={`p${pausing.key}`}
        open={pausing.open}
        busy={running === 'pause'}
        scheduled={campaign.scheduled}
        onClose={pausing.close}
        onConfirm={(holdPosts) => act('pause', () => api('POST', `/campaigns/${id}/pause`, { holdPosts }), 'Campaña en pausa', pausing.close)}
      />
      <ConfirmModal
        eyebrow="Campañas"
        open={closing.open}
        onClose={closing.close}
        busy={running === 'close'}
        title="¿Cerrar la campaña?"
        description={`Lo publicado se conserva. ${campaign.total - campaign.published > 0 ? 'Lo que no se publicó, incluido lo programado, vuelve a borrador sin fecha.' : ''} No se puede volver a abrir, pero sí duplicar.`}
        confirmLabel="Cerrar campaña"
        onConfirm={() => act('close', () => api('POST', `/campaigns/${id}/close`), 'Campaña cerrada', closing.close)}
      />
      <ConfirmModal
        eyebrow="Campañas"
        open={deleting.open}
        onClose={deleting.close}
        busy={running === 'delete'}
        title="¿Eliminar la campaña?"
        description={`«${campaign.name}» no tiene publicaciones. No se puede deshacer.`}
        confirmLabel="Eliminar"
        onConfirm={() =>
          void run('delete', () => api('DELETE', `/campaigns/${id}`), 'Campaña eliminada').then(
            (ok) => ok && void navigate('/campanas', { replace: true }),
          )
        }
      />
    </>
  )
}

function AddPosts({ id, open, onClose, onDone }: { id: string; open: boolean; onClose: () => void; onDone: () => Promise<void> }) {
  const { running, run } = useAction()
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  return (
    <Modal
      eyebrow="Campañas"
      open={open}
      onClose={onClose}
      busy={running !== undefined}
      size="lg"
      title="Añadir publicaciones"
      description="Si alguna estaba en otra campaña, pasa a esta. Conservan su fecha y su aprobación."
      footer={
        <>
          <Button disabled={running !== undefined} onClick={onClose}>
            Cancelar
          </Button>
          <Button
            variant="primary"
            loading={running !== undefined}
            disabled={!selected.size}
            onClick={() =>
              void run('add', () => api('POST', `/campaigns/${id}/posts`, { ids: [...selected] }).then(onDone), 'Añadidas a la campaña').then(
                (ok) => ok && onClose(),
              )
            }
          >
            Añadir {selected.size || ''}
          </Button>
        </>
      }
    >
      {open && (
        <PostPicker
          selected={selected}
          onSelect={setSelected}
          exclude={(post) => post.campaignId === id}
          emptyText="Todas las publicaciones ya están en esta campaña."
        />
      )}
    </Modal>
  )
}

function PauseModal({
  open,
  busy,
  scheduled,
  onClose,
  onConfirm,
}: {
  open: boolean
  busy: boolean
  scheduled: number
  onClose: () => void
  onConfirm: (hold: boolean) => void
}) {
  const [choice, setChoice] = useState<'salen' | 'detener'>('salen')
  return (
    <Modal
      eyebrow="Campañas"
      open={open}
      onClose={onClose}
      busy={busy}
      title="Pausar la campaña"
      description="Mientras esté en pausa no avisará de lo que le falta."
      footer={
        <>
          <Button disabled={busy} onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" loading={busy} onClick={() => onConfirm(choice === 'detener')}>
            Pausar
          </Button>
        </>
      }
    >
      <ChoiceCards
        label={scheduled === 1 ? 'Hay 1 publicación programada' : `Hay ${scheduled} publicaciones programadas`}
        value={choice}
        onChange={setChoice}
        options={[
          { value: 'salen', label: 'Que salgan igual', detail: 'Lo programado se publica en su fecha.' },
          { value: 'detener', label: 'Detenerlas también', detail: 'No sale nada de esta campaña hasta reanudarla.' },
        ]}
      />
    </Modal>
  )
}
