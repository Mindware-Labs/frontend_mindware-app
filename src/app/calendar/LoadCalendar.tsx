import { ArrowLeft, CalendarDays, Check, CircleCheck, Copy, Download, FilePenLine, Sparkles, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import {
  Button,
  ButtonLink,
  ConfirmModal,
  Details,
  DropZone,
  IconButton,
  Modal,
  Notice,
  Panel,
  Skeleton,
  Slide,
  Tabs,
  useToast,
  type PickedFile,
} from '../../ui'
import { api, ApiError } from '../api'
import { showDay, showMoment } from '../dates'
import { refreshScreens, useDialog, useLoad } from '../hooks'
import { LoadError } from '../LoadError'
import { useAction } from '../useAction'
import css from './Calendar.module.css'
import { CalendarGuide, TEMPLATE } from './CalendarGuide'
import { calendarPrompt } from './calendarPrompt'
import { calendarSteps, ConvertView, useConvert } from './Convert'
import type { Comparison, Loaded } from './planned'
import { amount, Review } from './ReviewCalendar'

type Part = 'cargar' | 'cargados' | 'formato'
/** Cada parte pide su ancho. */
const sizes = { cargar: 'ml', cargados: 'ml2', formato: 'lg' } as const
type Ready = { name: string; file: Blob; found: Comparison }

/** Calendarios desde Excel: cargar uno, ver los cargados y saber cómo tiene que ser el archivo. */
export function LoadCalendar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate()
  const toast = useToast()
  const { running, run } = useAction()
  const [part, setPart] = useState<Part>('cargar')
  const loaded = useLoad(() => api<Loaded[]>('GET', '/calendars'))
  const [converting, setConverting] = useState(false)
  const convert = useConvert(calendarPrompt)
  // Hacia dónde se fue la última vez, para que lo nuevo entre por ese lado.
  const [turn, setTurn] = useState(0)
  const [ready, setReady] = useState<Ready>()
  const [problem, setProblem] = useState<string>()
  const [remove, setRemove] = useState(false)
  // El calendario que se edita con un Excel que trae solo cambios.
  const [editing, setEditing] = useState<Loaded>()
  const [replace, setReplace] = useState<ReadonlySet<number>>(new Set())

  const read = async ([picked]: PickedFile[]) => {
    if (!picked) return
    setProblem(undefined)
    await run('read', async () => {
      try {
        if (!/\.xlsx$/i.test(picked.file.name)) throw new ApiError(0, 'Ese archivo no es un Excel .xlsx.')
        // Se copia ya: si el Excel se guarda de nuevo mientras se revisa, el navegador no podría enviarlo.
        const bytes = await picked.file.arrayBuffer().catch(() => {
          throw new ApiError(0, 'No pudimos leer el archivo. Cierra el Excel e inténtalo otra vez.')
        })
        const file = new Blob([bytes])
        const found = await api<Comparison>('POST', `/calendars/preview${editing ? `?calendar=${editing.id}` : ''}`, file)
        setReplace(new Set())
        setRemove(false)
        setTurn(1)
        setReady({ name: picked.file.name, file, found })
      } catch (failure) {
        if (!(failure instanceof ApiError)) throw failure
        setProblem(failure.message)
      }
    })
  }

  const save = ({ name, file, found }: Ready) =>
    run('save', async () => {
      const result = await api<{ name: string; startsOn: string; added: number; updated: number; removed: number; failed: number; posts: number; kept: number }>(
        'POST',
        editing
          ? `/calendars?name=${encodeURIComponent(name)}&calendar=${editing.id}&replace=${[...replace].map((index) => `${index}:${found.rows[index]!.revision}`).join(',')}`
          : `/calendars?name=${encodeURIComponent(name)}&remove=${remove}`,
        file,
      )
      toast({
        title: found.calendar ? `${result.name}: calendario actualizado` : `${result.name}: calendario cargado`,
        detail: [
          result.added && amount(result.added, 'nueva', 'nuevas'),
          result.updated && amount(result.updated, 'cambiada', 'cambiadas'),
          result.removed && amount(result.removed, 'quitada', 'quitadas'),
          result.posts && amount(result.posts, 'publicación al día', 'publicaciones al día'),
          result.kept && `${result.kept} con choque, sin cambiar`,
          result.failed && `${result.failed} con error, sin cargar`,
        ]
          .filter(Boolean)
          .join(', '),
      })
      // Se muestra el mes cargado, que puede no ser el que se estaba viendo.
      await navigate(`/calendario?dia=${result.startsOn}`, { replace: true })
    })

  // Al editar sin nada que cambiar, no hay nada que guardar.
  const idle = !!editing && !ready?.found.rows.some(({ state }) => state === 'cambia' || state === 'nueva') && !ready?.found.holidays.length
  const good = ready?.found.rows.filter(({ state }) => state !== 'error').length ?? 0
  const goConvert = (go: boolean) => {
    setTurn(go ? 1 : -1)
    setConverting(go)
    convert.setShown(false)
  }
  const edit = (calendar?: Loaded) => {
    setTurn(calendar ? 1 : -1)
    setProblem(undefined)
    setEditing(calendar)
  }
  const step = ready ? 'revisar' : editing ? 'editar' : converting ? 'convertir' : 'partes'
  return (
    <Modal
      eyebrow="Calendario"
      size={ready || (converting && convert.shown) ? 'xl' : converting ? 'ml' : sizes[part]}
      stage={`${step} ${step === 'partes' ? part : convert.shown}`}
      open={open}
      onClose={onClose}
      busy={running === 'save'}
      footnote={
        !ready &&
        (editing ? (
          <Button icon={ArrowLeft} disabled={running !== undefined} onClick={() => edit()}>
            Volver
          </Button>
        ) : (
          <Button icon={converting ? ArrowLeft : Sparkles} onClick={() => goConvert(!converting)}>
            {converting ? 'Volver' : 'Convertir con IA'}
          </Button>
        ))
      }
      title={ready ? (ready.found.calendar ? `Actualizar ${ready.found.calendar.name.toLowerCase()}` : ready.found.name) : editing ? `Editar ${editing.name.toLowerCase()}` : converting ? 'Convertir con IA' : 'Calendarios desde Excel'}
      description={
        ready
          ? `${ready.name}. Todavía no se ha guardado nada.`
          : editing
            ? 'Sube un Excel solo con lo que quieres cambiar. Antes de guardar verás qué cambia y qué choca.'
            : converting
              ? 'Pasa a la plantilla un calendario que ya tienes en otro formato.'
              : 'Sube el Excel con lo que piensas publicar y su concepto. Nada de esto sale en Instagram.'
      }
      footer={
        ready ? (
          <>
            <Button
              disabled={running !== undefined}
              onClick={() => {
                setTurn(-1)
                setReady(undefined)
              }}
            >
              Elegir otro archivo
            </Button>
            <Button variant="primary" icon={CircleCheck} loading={running === 'save'} disabled={idle} onClick={() => void save(ready)}>
              {ready.found.calendar ? 'Actualizar calendario' : `Cargar ${amount(good, 'publicación', 'publicaciones')}`}
            </Button>
          </>
        ) : (
          <>
            <Button onClick={onClose}>Cerrar</Button>
            {!editing && (
              <ButtonLink to={TEMPLATE} external variant={converting ? 'secondary' : 'primary'} icon={Download}>
                Descargar plantilla
              </ButtonLink>
            )}
            {converting && (
              <Button variant="primary" icon={convert.copied ? Check : Copy} onClick={() => void convert.copy()}>
                {convert.copied ? 'Prompt copiado' : 'Copiar prompt'}
              </Button>
            )}
          </>
        )
      }
    >
      <Slide view={step} turn={turn}>
        {ready ? (
          <Review found={ready.found} editing={!!editing} remove={remove} onRemove={setRemove} replace={replace} onReplace={setReplace} />
        ) : editing ? (
          <div className={css.form}>
            {problem && (
              <Notice tone="danger" title={problem}>
                No se cambió nada. Corrígelo y vuelve a subirlo.
              </Notice>
            )}
            <DropZone
              title={running === 'read' ? 'Leyendo el Excel' : 'Suelta aquí el Excel con los cambios'}
              hint="Por ejemplo, solo con las columnas «Código» y «Caption»."
              accept=".xlsx"
              multiple={false}
              disabled={running !== undefined}
              onFiles={(files) => void read(files)}
            />
            <Panel icon={FilePenLine} title="Qué tiene que llevar">
              <Details
                strong
                items={[
                  { label: 'Código', value: 'El mismo de cada publicación en el calendario. Así se sabe cuál cambia.' },
                  { label: 'Lo que cambia', value: 'Solo esas columnas, con el nombre de la plantilla: «Caption», «Fecha», «Hora», «Título»…' },
                  { label: 'Celdas vacías', value: 'No borran nada. Lo que no escribas se queda como está.' },
                  { label: 'Ya creadas', value: 'Su publicación también se pone al día. Si se cambió en la app o está aprobada, decides tú.' },
                ]}
              />
            </Panel>
          </div>
        ) : converting ? (
          <ConvertView {...convert} steps={calendarSteps} />
        ) : (
          <Tabs<Part>
            full
            label="Calendarios desde Excel"
            value={part}
            onChange={setPart}
            tabs={[
              { value: 'cargar', label: 'Cargar' },
              { value: 'cargados', label: 'Cargados', count: loaded.data?.length },
              { value: 'formato', label: 'Formato' },
            ]}
          >
            <>
              {part === 'cargar' && (
                <div className={css.form}>
                  {problem && (
                    <Notice tone="danger" title={problem}>
                      No se cargó nada. Corrígelo y vuelve a subirlo.
                    </Notice>
                  )}
                  <DropZone
                    title={running === 'read' ? 'Leyendo el Excel' : 'Suelta aquí el Excel del calendario'}
                    hint="Si ese mes ya está cargado, verás qué cambia y se actualiza."
                    accept=".xlsx"
                    multiple={false}
                    disabled={running !== undefined}
                    onFiles={(files) => void read(files)}
                  />
                  <Notice
                    title="El Excel lleva un formato"
                    action={
                      <Button size="sm" onClick={() => setPart('formato')}>
                        Ver el formato
                      </Button>
                    }
                  >
                    Usa la plantilla y mira qué va en cada columna antes de subirlo.
                  </Notice>
                  {!!loaded.data?.length && (
                    <Notice
                      title="¿Te faltó algo en uno ya cargado?"
                      action={
                        <Button size="sm" onClick={() => setPart('cargados')}>
                          Ver los cargados
                        </Button>
                      }
                    >
                      Edítalo con un Excel que traiga solo los códigos y lo que cambia, como los captions.
                    </Notice>
                  )}
                </div>
              )}
              {part === 'cargados' && <LoadedCalendars {...loaded} onEdit={edit} />}
              {part === 'formato' && <CalendarGuide />}
            </>
          </Tabs>
        )}
      </Slide>
    </Modal>
  )
}

function LoadedCalendars({
  data,
  error,
  reload,
  onEdit,
}: {
  data?: Loaded[]
  error: ApiError | null
  reload: () => Promise<void>
  onEdit: (calendar: Loaded) => void
}) {
  const removing = useDialog<Loaded>()
  const { running, run } = useAction()
  return (
    <Panel icon={CalendarDays} title="Calendarios cargados">
      <LoadError error={error} retry={reload} />
      {!data && !error && <Skeleton height="3rem" />}
      {data && !data.length && <p className={css.muted}>Ninguno todavía. Descarga la plantilla, llénala y súbela en «Cargar».</p>}
      {!!data?.length && (
        <ul className={css.lines}>
          {data.map((calendar) => (
            <li key={calendar.id}>
              <CalendarDays size={16} aria-hidden />
              <span>
                {calendar.name}
                <small>
                  {amount(calendar.planned, 'planeada', 'planeadas')}, del {showDay(calendar.startsOn)} al {showDay(calendar.endsOn)}.{' '}
                  {calendar.author}, {showMoment(calendar.updatedAt)}
                </small>
              </span>
              <Button size="sm" icon={FilePenLine} onClick={() => onEdit(calendar)}>
                Editar con Excel
              </Button>
              <IconButton icon={Trash2} size="sm" label={`Eliminar ${calendar.name}`} onClick={() => removing.show(calendar)} />
            </li>
          ))}
        </ul>
      )}
      <ConfirmModal
        key={removing.key}
        eyebrow="Calendario"
        open={removing.open}
        onClose={removing.close}
        busy={running !== undefined}
        title={`¿Eliminar el calendario ${removing.value?.name ?? ''}?`}
        description="Se quita lo planeado y no se puede deshacer. Las publicaciones que ya creaste a partir de él se quedan."
        confirmLabel="Eliminar calendario"
        onConfirm={() =>
          void run('remove', () => api('DELETE', `/calendars/${removing.value!.id}`), 'Calendario eliminado').then((ok) => {
            if (!ok) return
            removing.close()
            refreshScreens()
          })
        }
      />
    </Panel>
  )
}
