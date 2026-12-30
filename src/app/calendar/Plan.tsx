import { CalendarDays, CalendarOff, CalendarPlus, Pause, Play, X } from 'lucide-react'
import { useId, useState } from 'react'
import { Button, DateField, IconButton, Modal, Notice, Panel, TextField, today, useToast } from '../../ui'
import { api } from '../api'
import { showLongDay, showMoment } from '../dates'
import { useDialog, useLoad, useSubmit } from '../hooks'
import { LoadError } from '../LoadError'
import { useAction } from '../useAction'
import { useDiscard } from '../useDiscard'
import css from './Calendar.module.css'
import type { Rule } from './slots'
import { RulesEditor } from './RulesEditor'

type PlanData = { slots: Rule[]; pausedAt: string | null; skips: { day: string; reason: string }[] }

/** El plan general, en un modal. Los días se guardan con el botón; pausar y saltar días, al momento. */
export function Plan({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, error, reload } = useLoad(() => api<PlanData>('GET', '/plan'))
  if (error) {
    return (
      <Modal eyebrow="Calendario" open={open} onClose={onClose} title="Plan de publicación" footer={<Button onClick={onClose}>Cerrar</Button>}>
        <LoadError error={error} retry={reload} />
      </Modal>
    )
  }
  return data ? <PlanWindow data={data} reload={reload} open={open} onClose={onClose} /> : null
}

function PlanWindow({ data, reload, open, onClose }: { data: PlanData; reload: () => Promise<void>; open: boolean; onClose: () => void }) {
  const id = useId()
  const toast = useToast()
  const { running, run } = useAction()
  const skipping = useDialog<string>()
  const [rules, setRules] = useState(data.slots)
  const changed = JSON.stringify(rules) !== JSON.stringify(data.slots)
  const ready = changed && rules.every(({ at }) => at)
  const { leave, question } = useDiscard(changed, onClose, 'Calendario')
  const form = useSubmit(async () => {
    await api('PUT', '/plan', { slots: rules })
    toast({ title: 'Plan guardado', detail: 'Lo que ya estaba programado no cambia.' })
    onClose()
  })

  return (
    <>
      <Modal
        eyebrow="Calendario"
        size="lg"
        open={open}
        onClose={leave}
        busy={form.busy}
        title="Plan de publicación"
        description="Los días en que quieres publicar. El calendario avisa de los que sigan sin publicación."
        footer={
          <>
            <Button disabled={form.busy} onClick={leave}>
              Cancelar
            </Button>
            <Button type="submit" form={id} variant="primary" loading={form.busy} disabled={!ready}>
              Guardar plan
            </Button>
          </>
        }
      >
        {data.pausedAt && (
          <Notice
            tone="warn"
            title="El plan está en pausa"
            action={
              <Button size="sm" icon={Play} loading={running === 'resume'} onClick={() => void run('resume', () => api('POST', '/plan/resume').then(reload), 'Plan reanudado')}>
                Reanudar
              </Button>
            }
          >
            Desde {showMoment(data.pausedAt)} no pide publicaciones nuevas. Lo programado sale igual.
          </Notice>
        )}
        {form.general && <Notice tone="danger" title={form.general} />}
        <Panel
          icon={CalendarDays}
          title="Días de la semana"
          action={
            !data.pausedAt &&
            data.slots.length > 0 && (
              <Button size="sm" icon={Pause} loading={running === 'pause'} onClick={() => void run('pause', () => api('POST', '/plan/pause').then(reload), 'Plan en pausa')}>
                Pausar
              </Button>
            )
          }
        >
          <form id={id} className={css.form} onSubmit={form.submit} noValidate>
            <p className={css.muted}>
              {rules.length
                ? 'Se repite cada semana. Un día sin publicación aparece en el calendario como «Falta publicación».'
                : 'Todavía no hay días. Añade los días y horas en que quieres publicar, por ejemplo lunes, miércoles y jueves.'}
            </p>
            <RulesEditor rules={rules} onChange={setRules} error={form.of('slots')} />
          </form>
        </Panel>
        <Panel
          icon={CalendarOff}
          title="Días que se saltan"
          action={
            <Button size="sm" icon={CalendarPlus} onClick={() => skipping.show('')}>
              Saltar un día
            </Button>
          }
        >
          {data.skips.length ? (
            <ul className={css.lines}>
              {data.skips.map(({ day, reason }) => (
                <li key={day}>
                  <CalendarOff size={16} aria-hidden />
                  <span className={css.name}>
                    {showLongDay(day)}
                    {reason && <small>{reason}</small>}
                  </span>
                  <IconButton
                    icon={X}
                    size="sm"
                    label={`Recuperar el ${showLongDay(day)}`}
                    onClick={() => void run(day, () => api('DELETE', `/plan/skips/${day}`).then(reload), 'Día recuperado')}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p className={css.muted}>Ninguno. Úsalo para feriados: ese día el plan no pide publicación.</p>
          )}
        </Panel>
      </Modal>
      <SkipModal
        key={skipping.key}
        open={skipping.open}
        onClose={skipping.close}
        onDone={() => {
          skipping.close()
          void reload()
        }}
      />
      {question}
    </>
  )
}

/** Un día concreto en el que el plan no pide publicación. */
export function SkipModal({ day: start = '', open, onClose, onDone }: { day?: string; open: boolean; onClose: () => void; onDone: () => void }) {
  const id = useId()
  const toast = useToast()
  const [day, setDay] = useState(start)
  const [reason, setReason] = useState('')
  const form = useSubmit(async () => {
    await api('PUT', `/plan/skips/${day}`, { reason })
    toast({ title: 'Día saltado' })
    onDone()
  })
  return (
    <Modal
      eyebrow="Calendario"
      open={open}
      onClose={onClose}
      busy={form.busy}
      size="sm"
      title="Saltar un día"
      description="El plan no pedirá publicación ese día. Lo que ya esté programado sale igual."
      footer={
        <>
          <Button disabled={form.busy} onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form={id} variant="primary" loading={form.busy} disabled={!day}>
            Saltar día
          </Button>
        </>
      }
    >
      <form id={id} className={css.form} noValidate onSubmit={form.submit}>
        <DateField label="Día" value={day} min={today()} onChange={setDay} error={form.of('day')} />
        <TextField
          label="Motivo"
          optional
          maxLength={120}
          placeholder="Día de la Independencia"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          error={form.of('reason')}
        />
        {form.general && <Notice tone="danger" title={form.general} />}
      </form>
    </Modal>
  )
}
