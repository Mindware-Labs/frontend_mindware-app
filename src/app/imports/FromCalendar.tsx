import { CalendarDays, FileUp, Images } from 'lucide-react'
import { Button, ButtonLink, EmptyState, Modal, Panel, Progress, SelectField, Skeleton, today } from '../../ui'
import { api, type ApiError } from '../api'
import { showDay, showMoment } from '../dates'
import { useDialog } from '../hooks'
import { LoadError } from '../LoadError'
import { useAction } from '../useAction'
import css from './Imports.module.css'
import type { CalendarChoice } from './types'

/** Vienen del más nuevo al más antiguo: se propone el que está en curso o, si no, el próximo. */
export const chosenIn = (data: CalendarChoice[], picked?: string) =>
  data.find(({ id }) => id === picked) ?? data.findLast(({ endsOn }) => endsOn >= today()) ?? data[0]

/** Elegir el calendario que se va a completar con sus fotos y videos. */
export function FromCalendar({
  data,
  error,
  reload,
  picked,
  onPick,
  onOpen,
}: {
  data?: CalendarChoice[]
  error: ApiError | null
  reload: () => Promise<void>
  picked?: string
  onPick: (id: string) => void
  /** Ir a la carga. */
  onOpen: (id: string) => void
}) {
  const { running, run } = useAction()
  const waiting = useDialog<CalendarChoice>()

  if (error) return <LoadError error={error} retry={reload} />
  if (!data) return <Skeleton height="13rem" />
  if (!data.length) {
    return (
      <EmptyState
        card
        icon={CalendarDays}
        title="Todavía no hay calendarios"
        action={
          <ButtonLink to="/calendario/cargar" variant="primary" icon={FileUp}>
            Cargar calendario
          </ButtonLink>
        }
      >
        Carga primero el Excel del mes. Después podrás subir aquí todas sus fotos y videos de una vez.
      </EmptyState>
    )
  }

  const calendar = chosenIn(data, picked)!
  const left = calendar.total - calendar.filled

  const start = (fresh: boolean) =>
    run('start', async () => {
      const { id } = await api<{ id: string }>('POST', '/imports', { calendarId: calendar.id, fresh })
      waiting.close()
      onOpen(id)
    }).then((ok) => {
      // Otra persona pudo empezar una mientras tanto: así se ve y se puede elegir.
      if (!ok) void reload()
    })

  return (
    <Panel icon={CalendarDays} title="¿Qué calendario vas a completar?">
      <div className={css.pick}>
        {data.length > 1 && (
          <SelectField
            label="Calendario"
            value={calendar.id}
            onChange={onPick}
            options={data.map(({ id, name }) => ({ value: id, label: name }))}
          />
        )}
        <div className={css.month}>
          <strong>{calendar.name}</strong>
          <span>
            Del {showDay(calendar.startsOn)} al {showDay(calendar.endsOn)}
          </span>
        </div>
        {calendar.total > 0 ? (
          <Progress
            label={`Avance de ${calendar.name}`}
            parts={[
              { label: 'Con foto o video', value: calendar.filled, tone: 'accent' },
              { label: 'Por subir', value: left, tone: 'neutral' },
            ]}
          />
        ) : (
          <p className={css.muted}>Solo tiene historias, que se publican a mano.</p>
        )}
        <div className={css.end}>
          <span>
            {calendar.open
              ? `Hay una carga de ${calendar.open.author} sin guardar.`
              : calendar.total > 0 && (left ? `${left === 1 ? 'Falta 1' : `Faltan ${left}`} por subir.` : 'Todas tienen su foto o video. Si subes otra, te preguntamos antes de cambiarla.')}
          </span>
          <Button
            variant="primary"
            icon={Images}
            loading={running === 'start' && !waiting.open}
            disabled={!calendar.total}
            onClick={() => (calendar.open ? waiting.show(calendar) : void start(false))}
          >
            Subir fotos y videos
          </Button>
        </div>
      </div>
      <Modal
        eyebrow="Carga masiva"
        size="md"
        open={waiting.open}
        onClose={waiting.close}
        busy={running === 'start'}
        title={`Ya hay una carga de ${calendar.name.toLowerCase()} sin guardar`}
        description={
          calendar.open
            ? `La empezó ${calendar.open.author}, ${showMoment(calendar.open.createdAt)}. Puedes seguir con ella o empezar de nuevo.`
            : undefined
        }
        footer={
          <>
            <Button disabled={running === 'start'} onClick={waiting.close}>
              Cancelar
            </Button>
            <Button variant="danger" loading={running === 'start'} onClick={() => void start(true)}>
              Empezar de nuevo
            </Button>
            <Button
              variant="primary"
              disabled={running === 'start' || !calendar.open}
              onClick={() => {
                waiting.close()
                onOpen(calendar.open!.id)
              }}
            >
              Seguir con ella
            </Button>
          </>
        }
      >
        <p className={css.muted}>
          Si empiezas de nuevo, se pierde lo que se subió en ella y no se guardó. Las publicaciones que ya existen no cambian.
        </p>
      </Modal>
    </Panel>
  )
}
