import { CircleAlert, CircleHelp, Clock, Ellipsis, FileX, FileX2, ImageUp, Megaphone, RotateCcw, Save, Send, Shapes, Trash2, Undo2, X } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import { useNavigate, useNavigationType, useParams } from 'react-router'
import {
  Badge,
  Button,
  ButtonLink,
  type Column,
  ConfirmModal,
  DropZone,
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
  Tags,
  Thumb,
  TimeField,
  useToast,
  type PickedFile,
} from '../../ui'
import { api } from '../api'
import { showMoment, showSlot } from '../dates'
import { useDialog, useLoad } from '../hooks'
import { LoadError } from '../LoadError'
import { PageHeader } from '../PageHeader'
import { formatName, formats, postUrl, thumbUrl, useCampaigns, type Format, type Outcome } from '../posts/post'
import { PostName } from '../posts/PostName'
import { explainFailures } from '../posts/Posts'
import { MEDIA_TYPES } from '../posts/upload'
import { usePulse } from '../pulse'
import { useAction } from '../useAction'
import css from './Imports.module.css'
import { DecideModal } from './DecideModal'
import { RowModal } from './RowModal'
import { loadImport, useLeaving } from './open'
import { sendPieces } from './send'
import { rowStates, type ImportDetail, type Row } from './types'
import { SendingPanel, useSending } from './useSending'

export function ImportPage() {
  const { id } = useParams()
  return <Showing key={id} id={id!} />
}

type Bulk = 'time' | 'campaign' | 'format'

/** Los grupos de una carga de calendario, en el orden en que piden atención. */
const groups = [
  { value: 'decidir', label: 'Por decidir' },
  { value: 'error', label: 'Con error' },
  { value: 'aviso', label: 'Con aviso' },
  { value: 'lista', label: 'Listas' },
  { value: 'falta', label: 'Sin pieza' },
  { value: 'subida', label: 'Ya subidas' },
  { value: 'guardada', label: 'Guardadas' },
] as const

const amount = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

function Showing({ id }: { id: string }) {
  const navigate = useNavigate()
  const toast = useToast()
  const pulse = usePulse()
  const { running, run } = useAction()
  const { data: loaded, error, reload } = useLoad(() => loadImport(id))
  const [changed, setChanged] = useState<ImportDetail>()
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const editing = useDialog<Row>()
  const bulk = useDialog<Bulk>()
  const saving = useDialog<true>()
  const undoing = useDialog<true>()
  const discarding = useDialog<true>()
  const deciding = useDialog<Row[]>()
  const { sending, problem, send, cancel } = useSending()
  const [group, setGroup] = useState<Row['state'] | 'todas'>('todas')
  const data = changed ?? loaded
  // El calendario se despliega una vez, al llegar. Al recargar o con «atrás» del navegador, no.
  const [arriving, setArriving] = useState(useNavigationType() !== 'POP')
  const ready = !!data
  useEffect(() => {
    if (!arriving || !ready) return
    const timer = setTimeout(() => setArriving(false), 1600)
    return () => clearTimeout(timer)
  }, [arriving, ready])
  const { leaving, leave } = useLeaving()
  const goBack = (replace = false) => leave(() => void navigate('/carga', { replace, state: { returned: true } }))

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
  const calendar = data.import.calendar
  const pending = rows.filter(({ state }) => state === 'decidir')
  const toSave = summary.ready + summary.warned
  const editable = (row: Row) => (row.plannedId ? !row.targetLocked : !row.postId)
  const marked = rows.filter((row) => selected.has(row.id) && editable(row))
  const chosen = marked.map((row) => row.id)
  // La fecha de una publicación que ya existe se cambia en ella.
  const undated = marked.filter((row) => !row.targetId).map((row) => row.id)
  // En un calendario, algunas pueden estar ya en revisión o aprobadas.
  const ids = rows.flatMap(({ postId, plannedId, targetStatus }) => (postId && (!plannedId || targetStatus === 'borrador') ? postId : []))
  // Si el grupo que se veía se queda vacío, se vuelve a ver todo.
  const count = (state: Row['state']) => rows.filter((row) => row.state === state).length
  const shownGroup = group !== 'todas' && count(group) ? group : 'todas'

  const patch = (which: string[], changes: Record<string, unknown>) =>
    api<ImportDetail>('PATCH', `/imports/${id}/rows`, { ids: which, changes }).then(setChanged)

  const receive = (files: PickedFile[]) =>
    send(files.length, async (onProgress, signal) => {
      const { arrived, ...next } = await sendPieces(id, files, onProgress, signal)
      setChanged(next)
      setGroup('todas')
      toast({
        tone: arrived.applied || arrived.same || arrived.asking ? undefined : 'warn',
        title: arrived.applied
          ? amount(arrived.applied, 'publicación recibió su pieza', 'publicaciones recibieron su pieza')
          : 'Ninguna publicación recibió una pieza nueva',
        detail: [
          arrived.asking && amount(arrived.asking, 'ya tenía otra', 'ya tenían otra'),
          arrived.same && amount(arrived.same, 'ya tenía esa misma', 'ya tenían esa misma'),
          arrived.left && amount(arrived.left, 'archivo sin usar', 'archivos sin usar'),
        ]
          .filter(Boolean)
          .join(', '),
      })
      const asking = next.rows.filter(({ state }) => state === 'decidir')
      if (arrived.asking && asking.length) deciding.show(asking)
    })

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
      sort: ({ state }) => ['decidir', 'error', 'aviso', 'lista', 'falta', 'subida', 'guardada'].indexOf(state),
      cell: ({ state, issues, targetId, targetLocked }) => (
        <div className={css.result}>
          <Badge tone={rowStates[state].tone} icon={rowStates[state].icon}>
            {rowStates[state].label}
          </Badge>
          {issues.slice(0, 3).map(({ message }) => (
            <span key={message}>{message}</span>
          ))}
          {issues.length > 3 && <span>Y {issues.length - 3} más.</span>}
          {targetId && (state === 'lista' || state === 'aviso') && <span>Cambia la publicación que ya existe.</span>}
          {targetLocked && <span>Ya está publicada y no se puede cambiar.</span>}
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        back={{ to: '/carga', label: 'Carga masiva', onLeave: goBack }}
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
                  Guardar {calendar ? amount(toSave, 'publicación', 'publicaciones') : amount(toSave, 'borrador', 'borradores')}
                </Button>
              )}
            </div>
          )
        }
      />
      <div className={css.fill} data-arrive={arriving || undefined} data-leave={leaving || undefined}>
        {!open && <Notice title="Esta carga se deshizo">Se eliminó lo que creó y lo que cambió volvió a como estaba, salvo lo que ya se había publicado. Para volver a cargarla, empieza una nueva.</Notice>}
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
        {open && calendar && !data.import.calendarId && (
          <Notice tone="warn" title="Este calendario se eliminó">
            Lo que no se guardó ya no se puede completar. Las publicaciones creadas se conservan.
          </Notice>
        )}
        {problem && (
          <Notice tone="danger" title={problem}>
            No se cambió nada. Inténtalo otra vez.
          </Notice>
        )}
        {open && data.import.calendarId &&
          (sending ? (
            <SendingPanel sending={sending} onCancel={cancel}>
              No cierres esta pestaña. Al terminar, cada archivo aparece en su publicación.
            </SendingPanel>
          ) : (
            <DropZone
              folder
              title={`Suelta aquí las fotos y videos de ${data.import.name.toLowerCase()}`}
              hint={`Cada archivo va a su publicación por el código: ${rows[0]?.code ?? 'P1'}.png. En un carrusel, ${rows[0]?.code ?? 'P1'}-1.png, ${rows[0]?.code ?? 'P1'}-2.png, o una carpeta con el código.`}
              accept={MEDIA_TYPES}
              onFiles={(files) => void receive(files)}
            />
          ))}
        {open && pending.length > 0 && (
          <Notice
            tone="warn"
            title={pending.length === 1 ? '1 publicación ya tenía una pieza y llegó otra' : `${pending.length} publicaciones ya tenían una pieza y llegó otra`}
            action={
              <Button size="sm" icon={CircleHelp} onClick={() => deciding.show(pending)}>
                Decidir
              </Button>
            }
          >
            Hasta que decidas cuál se queda, no se guardan.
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
              ...(calendar
                ? ([
                    { label: 'Ya subidas', value: summary.uploaded, tone: 'accent' },
                    { label: 'Por decidir', value: summary.deciding, tone: 'warn' },
                    { label: 'Sin pieza', value: summary.missing, tone: 'neutral' },
                  ] as const)
                : []),
            ]}
          />}
        </div>
        <Table
          caption="Filas de la carga"
          noun={['fila', 'filas']}
          columns={columns}
          rows={shownGroup === 'todas' ? rows : rows.filter(({ state }) => state === shownGroup)}
          pageKey={shownGroup}
          toolbar={
            calendar && (
              <Tags<Row['state'] | 'todas'>
                label="Publicaciones del calendario"
                value={shownGroup}
                onChange={setGroup}
                options={[
                  { value: 'todas', label: 'Todas', count: rows.length },
                  ...groups.filter(({ value }) => count(value) > 0).map((item) => ({ ...item, count: count(item.value) })),
                ]}
              />
            )
          }
          getId={(row) => row.id}
          rowLabel={(row) => `fila ${row.code}`}
          onOpen={(row) => {
            const made = row.state === 'guardada' || row.state === 'subida' || row.targetLocked || (row.postId && !open)
            const post = row.targetId ?? row.postId
            if (made && post) void navigate(postUrl(post))
            else if (!open) return
            else if (row.state === 'decidir') deciding.show([row])
            else editing.show(row)
          }}
          selected={open ? selected : undefined}
          onSelect={open ? setSelected : undefined}
          bulkActions={
            <>
              <Button size="sm" icon={Clock} disabled={!undated.length} onClick={() => bulk.show('time')}>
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
            !open || !editable(row) ? null : row.plannedId ? (
              <RowActions
                label={`Acciones de ${row.code}`}
                items={[
                  { label: 'Subir o cambiar la pieza', icon: ImageUp, onSelect: () => (row.state === 'decidir' ? deciding.show([row]) : editing.show(row)) },
                  ...(['lista', 'aviso', 'error', 'decidir'].includes(row.state)
                    ? [
                        {
                          label: row.targetId ? 'Dejar como está en su publicación' : 'Quitar lo que se cargó',
                          icon: Undo2,
                          onSelect: () =>
                            void run(row.id, () => api<ImportDetail>('DELETE', `/imports/${id}/rows/${row.id}`).then(setChanged), 'Cambios quitados'),
                        },
                      ]
                    : []),
                ]}
              />
            ) : (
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
            )
          }
          empty={
            <EmptyState icon={FileX} title="No quedan filas" action={<ButtonLink to="/carga">Empezar otra carga</ButtonLink>}>
              Las quitaste todas.
            </EmptyState>
          }
        />
      </div>
      {files.length > 0 && (
        <Panel icon={FileX2} title={files.length === 1 ? '1 archivo no se cargó' : `${files.length} archivos no se cargaron`}>
          <ul className={css.files}>
            {files.map(({ path, problem, media }) => (
              <li key={path}>
                <div>
                  {media && <Thumb src={thumbUrl(media)} />}
                  <div>
                    <strong>{path}</strong>
                    <span>{problem}</span>
                  </div>
                </div>
                {media && open && data.import.calendarId && (
                  <SelectField
                    label="¿De qué publicación es?"
                    placeholder="Elige una"
                    value=""
                    disabled={running === path}
                    options={rows.filter(editable).map((row) => ({ value: row.id, label: `${row.code} ${row.title}` }))}
                    onChange={(row) =>
                      void run(path, async () => {
                        const next = await api<ImportDetail>('POST', `/imports/${id}/files`, { files: [{ path, media, row }] })
                        setChanged(next)
                        const asking = next.rows.filter((item) => item.id === row && item.state === 'decidir')
                        if (asking.length) deciding.show(asking)
                      })
                    }
                  />
                )}
              </li>
            ))}
          </ul>
        </Panel>
      )}
      <p className={css.muted}>
        {calendar ? 'Las historias no salen aquí: se publican a mano. ' : data.import.sheetName ? `Con ${data.import.sheetName}. ` : 'Sin Excel. '}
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
      <DecideModal
        key={`d${deciding.key}`}
        rows={deciding.value ?? []}
        open={deciding.open}
        busy={running === 'decide'}
        onClose={deciding.close}
        onSave={(decisions) =>
          void run('decide', () => api<ImportDetail>('POST', `/imports/${id}/decide`, decisions).then(setChanged), 'Decisiones aplicadas').then(
            (ok) => ok && deciding.close(),
          )
        }
      />
      <BulkModal
        key={`b${bulk.key}`}
        kind={bulk.value ?? 'time'}
        count={bulk.value === 'time' ? undated.length : chosen.length}
        open={bulk.open}
        busy={running === 'bulk'}
        onClose={bulk.close}
        onSave={(changes) => void run('bulk', () => patch(bulk.value === 'time' ? undated : chosen, changes), 'Filas cambiadas').then((ok) => ok && bulk.close())}
      />
      <Modal
        eyebrow="Carga masiva"
        open={saving.open}
        onClose={saving.close}
        busy={running === 'save'}
        size="sm"
        title={`¿Guardar ${calendar ? amount(toSave, 'publicación', 'publicaciones') : amount(toSave, 'borrador', 'borradores')}?`}
        description={[
          `${summary.ready} ${summary.ready === 1 ? 'lista' : 'listas'} y ${summary.warned} con aviso.`,
          summary.updates
            ? `${amount(summary.updates, 'cambia una publicación que ya existe', 'cambian publicaciones que ya existen')}; si estaba aprobada, vuelve a borrador.`
            : '',
          summary.deciding ? `${amount(summary.deciding, 'sigue', 'siguen')} por decidir y no se ${summary.deciding === 1 ? 'guarda' : 'guardan'}.` : '',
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
                void run('save', () => api<ImportDetail>('POST', `/imports/${id}/save`).then(setChanged), calendar ? 'Publicaciones guardadas' : 'Borradores guardados').then(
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
        description={`Se eliminan todas las publicaciones que creó, aunque estén programadas. ${calendar ? 'Las que cambió vuelven a como estaban, salvo que alguien las editara después. ' : ''}Las que ya se publicaron se conservan. No se puede recuperar.`}
        confirmLabel="Deshacer carga"
        onConfirm={() =>
          void run('undo', async () => {
            const { deleted, kept, restored } = await api<{ deleted: number; kept: number; restored: number }>('POST', `/imports/${id}/undo`)
            toast({ title: 'Carga deshecha', detail: `${deleted} eliminadas${restored ? `, ${restored} como estaban` : ''} y ${kept} conservadas.` })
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
        description={`Todavía no se guardó ninguna publicación. Para retomarla tendrás que subir ${calendar ? 'las fotos y videos' : 'la carpeta'} otra vez.`}
        confirmLabel="Descartar"
        onConfirm={() =>
          void run('discard', () => api('DELETE', `/imports/${id}`), 'Carga descartada').then(
            (ok) => {
              if (!ok) return
              discarding.close()
              goBack(true)
            },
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
