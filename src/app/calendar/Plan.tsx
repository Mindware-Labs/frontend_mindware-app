import { CalendarOff, CalendarPlus, Pause, Play, X } from 'lucide-react'
import { useId, useState } from 'react'
import { Button, ButtonLink, DateField, IconButton, Modal, Notice, Panel, Skeleton, TextField, today, useToast } from '../../ui'
import { api } from '../api'
import { showLongDay, showMoment } from '../dates'
import { useDialog, useLoad, useSubmit } from '../hooks'
import { LoadError } from '../LoadError'
import { PageHeader } from '../PageHeader'
import { useAction } from '../useAction'
import css from './Calendar.module.css'
import type { Rule } from './slots'
import { RulesEditor } from './RulesEditor'

type PlanData = { slots: Rule[]; pausedAt: string | null; skips: { day: string; reason: string }[] }

export function Plan() {
  const { data, error, reload } = useLoad(() => api<PlanData>('GET', '/plan'))
  const { running, run } = useAction()
  const skipping = useDialog<string>()
  const paused = !!data?.pausedAt

  return (
    <>
      <PageHeader title="Plan de publicación" action={<ButtonLink to="/calendario">Ver el calendario</ButtonLink>} />
      <LoadError error={error} retry={reload} />
      {!data && !error && <Skeleton height="16rem" />}
      {data && (
        <>
          {paused && (
            <Notice
              tone="warn"
              title="El plan está en pausa"
              action={
                <Button size="sm" icon={Play} loading={running === 'resume'} onClick={() => void run('resume', () => api('POST', '/plan/resume').then(reload), 'Plan reanudado')}>
                  Reanudar
                </Button>
              }
            >
              Desde {showMoment(data.pausedAt!)} no pide publicaciones nuevas. Lo programado sale igual.
            </Notice>
          )}
          <RulesPanel
            start={data.slots}
            onSaved={reload}
            pause={
              !paused &&
              data.slots.length > 0 && (
                <Button size="sm" icon={Pause} loading={running === 'pause'} onClick={() => void run('pause', () => api('POST', '/plan/pause').then(reload), 'Plan en pausa')}>
                  Pausar
                </Button>
              )
            }
          />
          <Panel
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
          <SkipModal
            key={skipping.key}
            open={skipping.open}
            onClose={skipping.close}
            onDone={() => {
              skipping.close()
              void reload()
            }}
          />
        </>
      )}
    </>
  )
}

function RulesPanel({ start, onSaved, pause }: { start: Rule[]; onSaved: () => Promise<void>; pause: React.ReactNode }) {
  const toast = useToast()
  const [rules, setRules] = useState(start)
  const changed = JSON.stringify(rules) !== JSON.stringify(start)
  const form = useSubmit(async () => {
    await api('PUT', '/plan', { slots: rules })
    await onSaved()
    toast({ title: 'Plan guardado', detail: 'Lo que ya estaba programado no cambia.' })
  })
  return (
    <Panel title="Días de la semana" action={pause}>
      <form className={css.form} onSubmit={form.submit} noValidate>
        <p className={css.muted}>
          {rules.length
            ? 'Se repite cada semana. Un día sin publicación aparece en el calendario como «Falta publicación».'
            : 'Todavía no hay días. Añade los días y horas en que quieres publicar, por ejemplo lunes, miércoles y jueves.'}
        </p>
        <RulesEditor rules={rules} onChange={setRules} error={form.of('slots')} />
        {form.general && <Notice tone="danger" title={form.general} />}
        <div className={css.end}>
          <Button type="submit" variant="primary" loading={form.busy} disabled={!changed || rules.some(({ at }) => !at)}>
            Guardar plan
          </Button>
        </div>
      </form>
    </Panel>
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
