import { CircleAlert, Clock, Ellipsis, FileX, FileX2, Megaphone, RotateCcw, Save, Send, Shapes, Trash2, X } from 'lucide-react'
import { useId, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import {
  Badge,
  Button,
  ButtonLink,
  type Column,
  ConfirmModal,
  EmptyState,
  Menu,
  Modal,
  Notice,
  Panel,
  Progress,
  RowActions,
  SelectField,
  Skeleton,
  Table,
  TimeField,
  useToast,
} from '../../ui'
import { api } from '../api'
import { showMoment, showSlot } from '../dates'
import { useDialog, useLoad } from '../hooks'
import { LoadError } from '../LoadError'
import { PageHeader } from '../PageHeader'
import { formatName, formats, postUrl, useCampaigns, type Format, type Outcome } from '../posts/post'
import { PostName } from '../posts/PostName'
import { explainFailures } from '../posts/Posts'
import { usePulse } from '../pulse'
import { useAction } from '../useAction'
import css from './Imports.module.css'
import { RowModal } from './RowModal'
import { rowStates, type ImportDetail, type Row } from './types'

export function ImportPage() {
  const { id } = useParams()
  return <Showing key={id} id={id!} />
}

type Bulk = 'time' | 'campaign' | 'format'

function Showing({ id }: { id: string }) {
  const navigate = useNavigate()
  const toast = useToast()
  const pulse = usePulse()
  const { running, run } = useAction()
  const { data: loaded, error, reload } = useLoad(() => api<ImportDetail>('GET', `/imports/${id}`))
  const [changed, setChanged] = useState<ImportDetail>()
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const editing = useDialog<Row>()
  const bulk = useDialog<Bulk>()
  const saving = useDialog<true>()
  const undoing = useDialog<true>()
  const discarding = useDialog<true>()
  const data = changed ?? loaded

  if (error?.status === 404) {
    return (
      <EmptyState icon={CircleAlert} title="Esta carga ya no existe" action={<ButtonLink to="/carga">Ver las demás</ButtonLink>}>
        Alguien la descartó.
      </EmptyState>
    )
  }
  if (error) return <LoadError error={error} retry={reload} />
  if (!data) return <Skeleton height="20rem" />

  const { summary, rows, files } = data
  const open = !data.import.undoneAt
  const toSave = summary.ready + summary.warned
  const chosen = rows.filter((row) => selected.has(row.id) && !row.postId).map((row) => row.id)
  const ids = rows.flatMap(({ postId }) => postId ?? [])

  const patch = (which: string[], changes: Record<string, unknown>) =>
    api<ImportDetail>('PATCH', `/imports/${id}/rows`, { ids: which, changes }).then(setChanged)

  const columns: Column<Row>[] = [
    {
      id: 'name',
      header: 'Publicación',
      sort: ({ code }) => code,
      cell: (row) => (
        <PostName
          post={{
            name: `${row.code} ${row.title || row.caption.split('\n')[0]!.slice(0, 80) || 'Sin título'}`,
            thumb: row.cover ?? row.media.find(({ hasThumb }) => hasThumb)?.id ?? null,
            format: row.format ?? 'imagen',
            pieces: row.media.length,
          }}
        />
      ),
    },
    {
      id: 'when',
      header: 'Fecha y hora',
      sort: ({ scheduledAt }) => scheduledAt ?? '9',
      cell: ({ scheduledAt, proposed }) =>
        scheduledAt ? `${showSlot(scheduledAt)}${proposed ? ' (propuesta)' : ''}` : 'Sin fecha',
    },
    {
      id: 'format',
      header: 'Formato',
      cell: ({ format, media }) =>
        format ? `${formatName(format)}${format === 'carrusel' && media.length ? ` de ${media.length}` : ''}` : 'Sin elegir',
    },
    { id: 'campaign', header: 'Campaña', cell: ({ campaign }) => campaign || 'Ninguna' },
    {
      id: 'state',
      header: 'Resultado',
      sort: ({ state }) => ['error', 'aviso', 'lista', 'guardada'].indexOf(state),
      cell: ({ state, issues }) => (
        <div className={css.result}>
          <Badge tone={rowStates[state].tone} icon={rowStates[state].icon}>
            {rowStates[state].label}
          </Badge>
          {issues.slice(0, 3).map(({ message }) => (
            <span key={message}>{message}</span>
          ))}
          {issues.length > 3 && <span>Y {issues.length - 3} más.</span>}
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        back={{ to: '/carga', label: 'Carga masiva' }}
        title={data.import.name}
        action={
          open && (
            <div className={css.row}>
              {data.import.savedAt ? (
                <Menu
                  icon={Ellipsis}
                  label="Más acciones"
                  items={[{ label: 'Deshacer la carga', icon: RotateCcw, danger: true, onSelect: () => undoing.show(true) }]}
                />
              ) : (
                <Button icon={Trash2} onClick={() => discarding.show(true)}>
                  Descartar
                </Button>
              )}
              {toSave > 0 && (
                <Button variant="primary" icon={Save} onClick={() => saving.show(true)}>
                  Guardar {toSave} {toSave === 1 ? 'borrador' : 'borradores'}
                </Button>
              )}
            </div>
          )
        }
      />
      {!open && <Notice title="Esta carga se deshizo">Se eliminó lo que creó, salvo lo que ya se había publicado. Para volver a cargarla, empieza una nueva.</Notice>}
      {open && ids.length > 0 && (
        <Notice
          tone="ok"
          title={ids.length === 1 ? '1 publicación guardada como borrador' : `${ids.length} publicaciones guardadas como borrador`}
          action={
            <Button
              size="sm"
              icon={Send}
              loading={running === 'submit'}
              onClick={() =>
                void run('submit', async () => {
                  const outcomes = await api<Outcome[]>('POST', '/posts/submit', { ids })
                  const sent = outcomes.filter(({ ok }) => ok).length
                  if (sent) toast({ title: sent === 1 ? '1 enviada a revisión' : `${sent} enviadas a revisión` })
                  if (sent < outcomes.length) toast({ tone: 'warn', title: 'Algunas no se enviaron', detail: explainFailures(outcomes) })
                  await pulse.refresh()
                })
              }
            >
              Enviarlas a revisión
            </Button>
          }
        >
          No saldrán hasta que alguien las apruebe.
        </Notice>
      )}
      <div className={css.form}>
        {open && <Progress
          label="Resultado de la carga"
          parts={[
            { label: 'Guardadas', value: summary.saved, tone: 'accent' },
            { label: 'Listas', value: summary.ready, tone: 'ok' },
            { label: 'Con aviso', value: summary.warned, tone: 'warn' },
            { label: 'Con error', value: summary.failed, tone: 'danger' },
          ]}
        />}
      </div>
      <Table
        caption="Filas de la carga"
        noun={['fila', 'filas']}
        columns={columns}
        rows={rows}
        getId={(row) => row.id}
        rowLabel={(row) => `fila ${row.code}`}
        onOpen={(row) => (row.postId ? void navigate(postUrl(row.postId)) : open && editing.show(row))}
        selected={open ? selected : undefined}
        onSelect={open ? setSelected : undefined}
        bulkActions={
          <>
            <Button size="sm" icon={Clock} disabled={!chosen.length} onClick={() => bulk.show('time')}>
              Cambiar hora
            </Button>
            <Button size="sm" icon={Megaphone} disabled={!chosen.length} onClick={() => bulk.show('campaign')}>
              Cambiar campaña
            </Button>
            <Button size="sm" icon={Shapes} disabled={!chosen.length} onClick={() => bulk.show('format')}>
              Cambiar formato
            </Button>
          </>
        }
        rowActions={(row) =>
          open && !row.postId ? (
            <RowActions
              label={`Acciones de la fila ${row.code}`}
              items={[
                {
                  label: 'Quitar de la carga',
                  icon: X,
                  danger: true,
                  onSelect: () =>
                    void run(row.id, () => api<ImportDetail>('DELETE', `/imports/${id}/rows/${row.id}`).then(setChanged), 'Fila quitada'),
                },
              ]}
            />
          ) : null
        }
        empty={
          <EmptyState icon={FileX} title="No quedan filas" action={<ButtonLink to="/carga">Empezar otra carga</ButtonLink>}>
            Las quitaste todas.
          </EmptyState>
        }
      />
      {files.length > 0 && (
        <Panel icon={FileX2} title={files.length === 1 ? '1 archivo no se cargó' : `${files.length} archivos no se cargaron`}>
          <ul className={css.files}>
            {files.map(({ path, problem }) => (
              <li key={path}>
                <strong>{path}</strong>
                <span>{problem}</span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
      <p className={css.muted}>
        {data.import.sheetName ? `Con ${data.import.sheetName}. ` : 'Sin Excel. '}
        Cargada por {data.import.author}, {showMoment(data.import.createdAt)}
      </p>

      {editing.value && (
        <RowModal
          key={`e${editing.key}`}
          row={editing.value}
          open={editing.open}
          onClose={editing.close}
          onSave={async (changes) => {
            await patch([editing.value!.id], changes)
            editing.close()
            toast({ title: 'Fila corregida' })
          }}
        />
      )}
      <BulkModal
        key={`b${bulk.key}`}
        kind={bulk.value ?? 'time'}
        count={chosen.length}
        open={bulk.open}
        busy={running === 'bulk'}
        onClose={bulk.close}
        onSave={(changes) => void run('bulk', () => patch(chosen, changes), 'Filas cambiadas').then((ok) => ok && bulk.close())}
      />
      <Modal
        eyebrow="Carga masiva"
        open={saving.open}
        onClose={saving.close}
        busy={running === 'save'}
        size="sm"
        title={`¿Guardar ${toSave} ${toSave === 1 ? 'borrador' : 'borradores'}?`}
        description={[
          `${summary.ready} ${summary.ready === 1 ? 'lista' : 'listas'} y ${summary.warned} con aviso.`,
          summary.failed ? `${summary.failed} con error ${summary.failed === 1 ? 'queda pendiente' : 'quedan pendientes'} de corregir aquí.` : '',
          'Nada se publica: después hay que aprobarlas.',
        ].join(' ')}
        footer={
          <>
            <Button disabled={running === 'save'} onClick={saving.close}>
              Cancelar
            </Button>
            <Button
              variant="primary"
              loading={running === 'save'}
              onClick={() =>
                void run('save', () => api<ImportDetail>('POST', `/imports/${id}/save`).then(setChanged), 'Borradores guardados').then(
                  (ok) => {
                    if (!ok) return
                    setSelected(new Set())
                    saving.close()
                  },
                )
              }
            >
              Guardar
            </Button>
          </>
        }
      />
      <ConfirmModal
        eyebrow="Carga masiva"
        open={undoing.open}
        onClose={undoing.close}
        busy={running === 'undo'}
        title="¿Deshacer la carga?"
        description="Se eliminan todas las publicaciones que creó, aunque estén programadas. Las que ya se publicaron se conservan. No se puede recuperar."
        confirmLabel="Deshacer carga"
        onConfirm={() =>
          void run('undo', async () => {
            const { deleted, kept } = await api<{ deleted: number; kept: number }>('POST', `/imports/${id}/undo`)
            toast({ title: 'Carga deshecha', detail: `${deleted} eliminadas y ${kept} conservadas.` })
            setChanged(await api<ImportDetail>('GET', `/imports/${id}`))
            await pulse.refresh()
          }).then((ok) => ok && undoing.close())
        }
      />
      <ConfirmModal
        eyebrow="Carga masiva"
        open={discarding.open}
        onClose={discarding.close}
        busy={running === 'discard'}
        title="¿Descartar la carga?"
        description="Todavía no se guardó ninguna publicación. Para retomarla tendrás que subir la carpeta otra vez."
        confirmLabel="Descartar"
        onConfirm={() =>
          void run('discard', () => api('DELETE', `/imports/${id}`), 'Carga descartada').then(
            (ok) => ok && void navigate('/carga', { replace: true }),
          )
        }
      />
    </>
  )
}

/** El mismo cambio para varias filas. */
function BulkModal({
  kind,
  count,
  open,
  busy,
  onClose,
  onSave,
}: {
  kind: Bulk
  count: number
  open: boolean
  busy: boolean
  onClose: () => void
  onSave: (changes: Record<string, unknown>) => void
}) {
  const id = useId()
  const campaigns = useCampaigns().filter(({ state }) => state !== 'cerrada')
  const [value, setValue] = useState('')
  const none = 'ninguna'
  return (
    <Modal
      eyebrow="Carga masiva"
      open={open}
      onClose={onClose}
      busy={busy}
      size="sm"
      title={{ time: 'Cambiar la hora', campaign: 'Cambiar la campaña', format: 'Cambiar el formato' }[kind]}
      description={`Se aplica a ${count === 1 ? '1 fila' : `${count} filas`}.${kind === 'time' ? ' Cada una conserva su día.' : ''}`}
      footer={
        <>
          <Button disabled={busy} onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form={id} variant="primary" loading={busy} disabled={!value}>
            Cambiar
          </Button>
        </>
      }
    >
      <form
        id={id}
        onSubmit={(event) => {
          event.preventDefault()
          onSave({ [kind]: kind === 'campaign' && value === none ? '' : value })
        }}
      >
        {kind === 'time' && <TimeField label="Hora" value={value} onChange={setValue} />}
        {kind === 'campaign' && (
          <SelectField
            label="Campaña"
            value={value}
            onChange={setValue}
            options={[{ value: none, label: 'Sin campaña' }, ...campaigns.map(({ name }) => ({ value: name, label: name }))]}
          />
        )}
        {kind === 'format' && <SelectField label="Formato" value={value as Format | ''} onChange={setValue} options={formats} />}
      </form>
    </Modal>
  )
}
