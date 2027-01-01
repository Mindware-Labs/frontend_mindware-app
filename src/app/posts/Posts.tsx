import { CircleDot, Copy, FileText, Pencil, Plus, SearchX, Send, Trash2, Upload } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useNavigationType } from 'react-router'
import {
  Button,
  ButtonLink,
  ConfirmModal,
  EmptyState,
  Filters,
  RowActions,
  SearchField,
  StatusBadge,
  Table,
  postStatus,
  useToast,
  type Column,
} from '../../ui'
import { api } from '../api'
import { showAgo } from '../dates'
import { useDialog, useLoadBy } from '../hooks'
import { LoadError } from '../LoadError'
import { PageHeader } from '../PageHeader'
import { usePulse } from '../pulse'
import { useAction } from '../useAction'
import { useFilters } from '../useFilters'
import { editPostUrl, formatName, newPostUrl, type Outcome, type PostSummary, postUrl, withQuery } from './post'
import { CampaignFilter, FilterSelect, FormatFilter, PersonFilter } from './PostFilters'
import css from './Posts.module.css'
import { PostName, showWhen } from './PostName'

const statuses = Object.entries(postStatus).map(([value, { label, icon }]) => ({ value, label, icon }))

/** El primer motivo basta para saber qué hacer; los demás se ven al abrir cada una. */
export const explainFailures = (outcomes: Outcome[]) => {
  const failed = outcomes.filter(({ ok }) => !ok)
  return failed.map(({ name, message }) => `«${name}»: ${message}`).join(' ')
}

/** Lo que tarda en irse el listado; lo mismo que dura `off` en los estilos. */
const LEAVE = 240

export function Posts() {
  const navigate = useNavigate()
  const toast = useToast()
  const pulse = usePulse()
  const { running, run } = useAction()
  const { values, update, active, count, clear } = useFilters(['texto', 'estado', 'formato', 'campana', 'persona'] as const)
  const path = withQuery('/posts', {
    search: values.texto,
    status: values.estado,
    format: values.formato,
    campaign: values.campana,
    author: values.persona,
    recent: true,
  })
  const { data, error, reload } = useLoadBy(path, () => api<PostSummary[]>('GET', path))
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  // Al volver de una publicación, el listado entra una vez. Al recargar, buscar u ordenar no se repite.
  const pushed = useNavigationType() === 'PUSH'
  const { state } = useLocation() as { state: { returned?: boolean } | null }
  const [returning, setReturning] = useState(pushed && !!state?.returned)
  const ready = !!data
  useEffect(() => {
    if (!returning || !ready) return
    const timer = setTimeout(() => setReturning(false), 1200)
    return () => clearTimeout(timer)
  }, [returning, ready])
  // Al ir a la carga masiva, el listado se va hacia la izquierda y la pantalla nueva entra por la derecha.
  const [leaving, setLeaving] = useState(false)
  useEffect(() => {
    if (!leaving) return
    const timer = setTimeout(() => void navigate('/carga'), LEAVE)
    return () => clearTimeout(timer)
  }, [leaving, navigate])
  const goToImports = () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) void navigate('/carga')
    else setLeaving(true)
  }
  const deleting = useDialog<PostSummary>()

  const chosen = data?.filter(({ id }) => selected.has(id)) ?? []
  const drafts = chosen.filter(({ status }) => status === 'borrador')

  const submit = () =>
    run('submit', async () => {
      const outcomes = await api<Outcome[]>('POST', '/posts/submit', { ids: drafts.map(({ id }) => id) })
      const sent = outcomes.filter(({ ok }) => ok).length
      if (sent) toast({ title: sent === 1 ? '1 enviada a revisión' : `${sent} enviadas a revisión` })
      if (sent < outcomes.length) {
        toast({ tone: 'warn', title: 'Algunas siguen en borrador', detail: explainFailures(outcomes) })
      }
      setSelected(new Set())
      await Promise.all([reload(), pulse.refresh()])
    })

  const columns: Column<PostSummary>[] = [
    { id: 'name', header: 'Publicación', sort: ({ name }) => name, cell: (post) => <PostName post={post} /> },
    { id: 'status', header: 'Estado', sort: ({ status }) => postStatus[status].label, cell: ({ status }) => <StatusBadge status={status} /> },
    {
      id: 'when',
      header: 'Fecha',
      sort: (post) => post.publishedAt ?? post.scheduledAt ?? '',
      cell: showWhen,
    },
    { id: 'format', header: 'Formato', sort: ({ format }) => format, cell: ({ format }) => formatName(format) },
    { id: 'campaign', header: 'Campaña', sort: ({ campaign }) => campaign ?? '', cell: ({ campaign }) => campaign ?? 'Ninguna' },
    { id: 'updated', header: 'Último cambio', sort: ({ updatedAt }) => updatedAt, cell: ({ updatedAt }) => showAgo(updatedAt) },
  ]

  return (
    <>
      <PageHeader
        title="Publicaciones"
        action={
          <div className={css.row}>
            <ButtonLink to="/carga" icon={Upload} onLeave={goToImports}>
              Cargar varias
            </ButtonLink>
            <ButtonLink to={newPostUrl()} variant="primary" icon={Plus}>
              Crear publicación
            </ButtonLink>
          </div>
        }
      />
      <LoadError error={error} retry={reload} />
      {(data || !error) && (
        <div className={css.list} data-returning={returning || undefined} data-leave={leaving || undefined}>
          <Table
            caption="Publicaciones"
            noun={['publicación', 'publicaciones']}
            pageKey={path}
            toolbar={
              <Filters
                count={count}
                onClear={clear}
                search={<SearchField label="Buscar por nombre o texto" value={values.texto} onChange={(texto) => update({ texto })} />}
              >
                <FilterSelect label="Estado" all="Todos" icon={CircleDot} options={statuses} value={values.estado} onChange={(estado) => update({ estado })} />
                <FormatFilter value={values.formato} onChange={(formato) => update({ formato })} />
                <CampaignFilter value={values.campana} onChange={(campana) => update({ campana })} />
                <PersonFilter value={values.persona} onChange={(persona) => update({ persona })} />
              </Filters>
            }
            columns={columns}
            rows={data ?? []}
            loading={!data}
            getId={({ id }) => id}
            rowLabel={({ name }) => name}
            onOpen={({ id, name }) => void navigate(postUrl(id), { state: { name } })}
            selected={selected}
            onSelect={setSelected}
            bulkActions={
              <Button size="sm" icon={Send} loading={running === 'submit'} disabled={!drafts.length} onClick={() => void submit()}>
                {drafts.length ? `Enviar ${drafts.length} a revisión` : 'Ninguna está en borrador'}
              </Button>
            }
            rowActions={(post) => (
              <RowActions
                label={`Acciones de ${post.name}`}
                items={[
                  ...(post.status === 'publicada' ? [] : [{ label: 'Editar', icon: Pencil, onSelect: () => void navigate(editPostUrl(post.id)) }]),
                  {
                    label: 'Duplicar',
                    icon: Copy,
                    onSelect: () =>
                      void run('duplicate', async () => {
                        const { id } = await api<{ id: string }>('POST', `/posts/${post.id}/duplicate`)
                        await navigate(editPostUrl(id))
                      }, 'Publicación duplicada'),
                  },
                  ...(post.status === 'publicada'
                    ? []
                    : [{ label: 'Eliminar', icon: Trash2, danger: true, onSelect: () => deleting.show(post) }]),
                ]}
              />
            )}
            empty={
              active ? (
                <EmptyState icon={SearchX} title="Ninguna coincide" action={<Button onClick={clear}>Limpiar filtros</Button>}>
                  Prueba con otro texto o quita algún filtro.
                </EmptyState>
              ) : (
                <EmptyState
                  icon={FileText}
                  title="Todavía no hay publicaciones"
                  action={<ButtonLink to={newPostUrl()} icon={Plus}>Crear publicación</ButtonLink>}
                >
                  Crea la primera o carga el mes completo desde una carpeta.
                </EmptyState>
              )
            }
          />
        </div>
      )}
      <DeletePost
        key={deleting.key}
        post={deleting.value}
        open={deleting.open}
        onClose={deleting.close}
        onDone={() => {
          deleting.close()
          void reload()
        }}
      />
    </>
  )
}

export function DeletePost({
  post,
  open,
  onClose,
  onDone,
}: {
  post?: { id: string; name: string; status: string }
  open: boolean
  onClose: () => void
  onDone: () => void
}) {
  const { running, run } = useAction()
  return (
    <ConfirmModal
      eyebrow="Publicaciones"
      open={open}
      onClose={onClose}
      busy={running !== undefined}
      title="¿Eliminar la publicación?"
      description={`«${post?.name}» ${post?.status === 'programada' ? 'no saldrá y ' : ''}desaparecerá para todo el equipo. No se puede deshacer; sus últimos datos quedan en la auditoría.`}
      confirmLabel="Eliminar"
      onConfirm={() =>
        void run('delete', () => api('DELETE', `/posts/${post!.id}`), 'Publicación eliminada').then((ok) => ok && onDone())
      }
    />
  )
}
