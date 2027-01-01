import { ArrowLeft, CalendarDays, Check, CircleAlert, CircleCheck, Copy, Download, Equal, PencilLine, Plus, Sparkles, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import {
  Badge,
  Button,
  ButtonLink,
  Checkbox,
  ConfirmModal,
  DropZone,
  EmptyState,
  IconButton,
  Modal,
  Notice,
  Panel,
  Skeleton,
  Slide,
  Table,
  Tabs,
  Tags,
  useToast,
  type PickedFile,
} from '../../ui'
import { api, ApiError } from '../api'
import { showClock, showDay, showMoment } from '../dates'
import { refreshScreens, useDialog, useLoad } from '../hooks'
import { LoadError } from '../LoadError'
import { useAction } from '../useAction'
import css from './Calendar.module.css'
import { CalendarGuide, TEMPLATE } from './CalendarGuide'
import { calendarPrompt } from './calendarPrompt'
import { calendarSteps, ConvertView, useConvert } from './Convert'
import { type Compared, type Comparison, type Loaded } from './planned'
import { BriefModal, FormatBadge } from './PlannedModal'

const states = {
  nueva: { label: 'Nueva', many: 'Nuevas', tone: 'accent', icon: Plus },
  cambia: { label: 'Cambia', many: 'Cambian', tone: 'warn', icon: PencilLine },
  igual: { label: 'Igual', many: 'Sin cambios', tone: 'neutral', icon: Equal },
  error: { label: 'Con error', many: 'Con error', tone: 'danger', icon: CircleAlert },
} as const

const amount = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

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
        const found = await api<Comparison>('POST', '/calendars/preview', file)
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
      const result = await api<{ name: string; startsOn: string; added: number; updated: number; removed: number; failed: number }>(
        'POST',
        `/calendars?name=${encodeURIComponent(name)}&remove=${remove}`,
        file,
      )
      toast({
        title: found.calendar ? `${result.name}: calendario actualizado` : `${result.name}: calendario cargado`,
        detail: [
          result.added && amount(result.added, 'nueva', 'nuevas'),
          result.updated && amount(result.updated, 'cambiada', 'cambiadas'),
          result.removed && amount(result.removed, 'quitada', 'quitadas'),
          result.failed && `${result.failed} con error, sin cargar`,
        ]
          .filter(Boolean)
          .join(', '),
      })
      // Se muestra el mes cargado, que puede no ser el que se estaba viendo.
      await navigate(`/calendario?dia=${result.startsOn}`, { replace: true })
    })

  const good = ready?.found.rows.filter(({ state }) => state !== 'error').length ?? 0
  const goConvert = (go: boolean) => {
    setTurn(go ? 1 : -1)
    setConverting(go)
    convert.setShown(false)
  }
  const step = ready ? 'revisar' : converting ? 'convertir' : 'partes'
  return (
    <Modal
      eyebrow="Calendario"
      size={ready || (converting && convert.shown) ? 'xl' : converting ? 'ml' : sizes[part]}
      stage={`${step} ${step === 'partes' ? part : convert.shown}`}
      open={open}
      onClose={onClose}
      busy={running === 'save'}
      footnote={
        !ready && (
          <Button icon={converting ? ArrowLeft : Sparkles} onClick={() => goConvert(!converting)}>
            {converting ? 'Volver' : 'Convertir con IA'}
          </Button>
        )
      }
      title={ready ? (ready.found.calendar ? `Actualizar ${ready.found.calendar.name.toLowerCase()}` : ready.found.name) : converting ? 'Convertir con IA' : 'Calendarios desde Excel'}
      description={
        ready
          ? `${ready.name}. Todavía no se ha guardado nada.`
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
            <Button variant="primary" icon={CircleCheck} loading={running === 'save'} onClick={() => void save(ready)}>
              {ready.found.calendar ? 'Actualizar calendario' : `Cargar ${amount(good, 'publicación', 'publicaciones')}`}
            </Button>
          </>
        ) : (
          <>
            <Button onClick={onClose}>Cerrar</Button>
            <ButtonLink to={TEMPLATE} external variant={converting ? 'secondary' : 'primary'} icon={Download}>
              Descargar plantilla
            </ButtonLink>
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
          <Review found={ready.found} remove={remove} onRemove={setRemove} />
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
                </div>
              )}
              {part === 'cargados' && <LoadedCalendars {...loaded} />}
              {part === 'formato' && <CalendarGuide />}
            </>
          </Tabs>
        )}
      </Slide>
    </Modal>
  )
}

function Review({ found, remove, onRemove }: { found: Comparison; remove: boolean; onRemove: (remove: boolean) => void }) {
  const [state, setState] = useState<Compared['state'] | 'todas'>('todas')
  const reading = useDialog<Compared>()
  const count = (which: string) => found.rows.filter((row) => row.state === which).length
  const failed = count('error')
  const { missing } = found
  return (
    <div className={css.form}>
      {failed > 0 && (
        <Notice tone="warn" title={failed === 1 ? '1 fila tiene un error y no se cargará' : `${failed} filas tienen un error y no se cargarán`}>
          Puedes cargar las demás, corregir el Excel y subirlo otra vez.
        </Notice>
      )}
      {found.warnings.length > 0 && (
        <Notice tone="warn" title="Revisa esto en el Excel">
          {found.warnings.join(' ')}
        </Notice>
      )}
      {missing.length > 0 && (
        <Notice title={`${amount(missing.length, 'publicación planeada ya no viene', 'publicaciones planeadas ya no vienen')} en el Excel`}>
          {missing.map(({ code }) => code).join(', ')}. Si no marcas la casilla, se quedan como están.
        </Notice>
      )}
      {missing.length > 0 && <Checkbox label="Quitar también las que ya no vienen" checked={remove} onChange={onRemove} />}
      <Table
        caption={`Filas de ${found.name}`}
        noun={['fila', 'filas']}
        pageKey={state}
        rows={state === 'todas' ? found.rows : found.rows.filter((row) => row.state === state)}
        getId={(row) => String(found.rows.indexOf(row))}
        rowLabel={({ code, title }) => `${code} ${title}`}
        onOpen={reading.show}
        toolbar={
          <Tags
            label="Filas"
            value={state}
            onChange={setState}
            options={[
              { value: 'todas', label: 'Todas', count: found.rows.length },
              ...(Object.keys(states) as Compared['state'][])
                .filter((which) => count(which) > 0)
                .map((which) => ({ value: which, label: states[which].many, count: count(which) })),
            ]}
          />
        }
        columns={[
          { id: 'title', header: 'Publicación', cell: ({ code, title }) => [code, title].filter(Boolean).join(' ') || 'Sin código' },
          {
            id: 'when',
            header: 'Fecha',
            sort: ({ day, at }) => `${day ?? ''}${at ?? ''}`,
            cell: ({ day, at }) => (day ? `${showDay(day)}${at ? `, ${showClock(at)}` : ''}` : 'Sin fecha'),
          },
          { id: 'format', header: 'Formato', cell: ({ format }) => (format ? <FormatBadge format={format} /> : 'Sin formato') },
          { id: 'concept', header: 'Concepto', cell: ({ concept }) => <span className={css.clip}>{concept || 'Sin concepto'}</span> },
          {
            id: 'state',
            header: 'Al guardar',
            cell: ({ state: which, problems, changes, hasPost }) => (
              <span className={css.result}>
                <Badge tone={states[which].tone} icon={states[which].icon}>
                  {states[which].label}
                </Badge>
                {problems.map((text) => (
                  <small key={text}>{text}</small>
                ))}
                {which === 'cambia' && <small>{changes.join(', ')}</small>}
                {which === 'cambia' && hasPost && <small>Su publicación ya existe y no se toca.</small>}
              </span>
            ),
          },
        ]}
        empty={<EmptyState icon={CalendarDays} title="No hay filas así">Elige otro grupo arriba.</EmptyState>}
      />
      {reading.value && <BriefModal key={reading.key} item={reading.value} open={reading.open} onClose={reading.close} />}
    </div>
  )
}

function LoadedCalendars({ data, error, reload }: { data?: Loaded[]; error: ApiError | null; reload: () => Promise<void> }) {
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
