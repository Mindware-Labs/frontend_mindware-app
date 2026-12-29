import { CircleAlert, CircleCheck, CircleQuestionMark, RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Badge, Button, Details, Notice, Panel, Skeleton } from '../ui'
import css from './App.module.css'
import { getHealth, type Health } from './api'

/** Pantalla provisional: comprueba que las partes de la app se hablan. La sustituirá Inicio. */
export function App() {
  const [health, setHealth] = useState<Health | null>(null)
  const [loading, setLoading] = useState(true)

  const check = useCallback(async () => {
    setLoading(true)
    setHealth(await getHealth())
    setLoading(false)
  }, [])

  useEffect(() => {
    document.title = 'Mindware App'
    void check()
  }, [check])

  const items = [
    { label: 'Backend', ok: health?.backend },
    { label: 'Base de datos', ok: health?.database },
    { label: 'Almacenamiento', ok: health?.storage },
  ]

  return (
    <main className={css.page}>
      <h1>Mindware App</h1>
      <Panel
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
          Ejecuta iniciar.ps1, en la carpeta mindware-app, y vuelve a comprobar.
        </Notice>
      )}
      <p>
        <a href="/laboratorio">Abrir el laboratorio de diseño</a>
      </p>
    </main>
  )
}
