import { Mail } from 'lucide-react'
import { useState } from 'react'
import { Notice, Panel, Skeleton, Switch, useToast } from '../../ui'
import { api, ApiError } from '../api'
import { useLoad } from '../hooks'
import css from './AlertsPanel.module.css'

const optional = [
  { kind: 'revision', label: 'Espera aprobación', detail: 'Cuando alguien envía algo a revisión.' },
  { kind: 'sin_aprobar', label: 'Sale pronto y sin aprobar', detail: '24 horas y 2 horas antes.' },
  { kind: 'devuelta', label: 'Te devolvieron una publicación', detail: 'Con lo que hay que cambiar.' },
  { kind: 'comentario', label: 'Comentario nuevo', detail: 'En publicaciones donde participas.' },
  { kind: 'dias', label: 'Planeadas, sin publicación', detail: 'Un resumen diario a las 8:00 a. m. con lo del calendario que falta por crear.' },
  { kind: 'campana', label: 'Campaña sin contenido suficiente', detail: '7 días antes de empezar.' },
]

/** Qué avisos llegan también por correo. Se guarda al momento. */
export function AlertsPanel() {
  const toast = useToast()
  const { data, error } = useLoad(() => api<{ muted: string[] }>('GET', '/profile/alerts'))
  const [changed, setChanged] = useState<string[]>()
  const muted = changed ?? data?.muted

  const toggle = async (kind: string, on: boolean) => {
    const before = muted!
    const next = on ? before.filter((item) => item !== kind) : [...before, kind]
    setChanged(next)
    try {
      await api('PUT', '/profile/alerts', { muted: next })
      toast({ title: on ? 'Correo activado' : 'Correo desactivado' })
    } catch (problem) {
      if (!(problem instanceof ApiError)) throw problem
      setChanged(before)
      toast({ tone: 'danger', title: problem.message })
    }
  }

  return (
    <Panel icon={Mail} title="Avisos por correo">
      {error && <Notice tone="danger" title={error.message} />}
      {!muted && !error && <Skeleton />}
      {muted && (
        <div className={css.list}>
          {optional.map(({ kind, label, detail }) => (
            <Switch key={kind} label={label} detail={detail} checked={!muted.includes(kind)} onChange={(on) => void toggle(kind, on)} />
          ))}
          <p>Las publicaciones fallidas, los problemas con Instagram y la seguridad de tu cuenta siempre se envían.</p>
        </div>
      )}
    </Panel>
  )
}
