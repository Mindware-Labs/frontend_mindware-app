import { Activity, CircleAlert, CircleCheck, CircleQuestionMark, RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Badge, Button, Details, Notice, Panel, Skeleton } from '../ui'
import css from './SystemStatus.module.css'
import { getHealth, type Health } from './api'
import { useTitle } from './hooks'

/** Aparece cuando la app no puede cargar, y en /estado. Dice qué parte falla. */
export function SystemStatus({ onRecover }: { onRecover?: () => void }) {
  const [health, setHealth] = useState<Health | null>(null)
  const [loading, setLoading] = useState(true)

  const check = useCallback(async () => {
    setLoading(true)
    const now = await getHealth()
    setHealth(now)
    setLoading(false)
    if (now.database) onRecover?.()
  }, [onRecover])

  useTitle('Estado del sistema')
  useEffect(() => void check(), [check])

  const items = [
    { label: 'Backend', ok: health?.backend },
    { label: 'Base de datos', ok: health?.database },
    { label: 'Almacenamiento', ok: health?.storage },
  ]

  return (
    <main className={css.page}>
      <h1>Mindware App</h1>
      <Panel
        icon={Activity}
        title="Estado del sistema"
        action={
          <Button size="sm" icon={RefreshCw} loading={loading} onClick={check}>
            Comprobar
          </Button>
        }
      >
        <Details
          items={items.map(({ label, ok }) => ({
            label,
            value:
              ok === undefined ? (
                <Skeleton width="6rem" />
              ) : ok === null ? (
                <Badge icon={CircleQuestionMark}>Sin comprobar</Badge>
              ) : ok ? (
                <Badge tone="ok" icon={CircleCheck}>Funciona</Badge>
              ) : (
                <Badge tone="danger" icon={CircleAlert}>No responde</Badge>
              ),
          }))}
        />
      </Panel>
      {health && !health.backend && (
        <Notice tone="danger" title="No se pudo llegar al backend">
          Ejecuta iniciar.ps1, en la carpeta mindware-app/backend, y vuelve a comprobar.
        </Notice>
      )}
    </main>
  )
}
