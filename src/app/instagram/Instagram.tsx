import { AtSign, CircleAlert, CircleCheck, KeyRound, OctagonX, Play, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Badge, Button, Columns, ConfirmModal, Details, Notice, Panel, PasswordField, Progress, Skeleton, useToast } from '../../ui'
import { api } from '../api'
import { showAgo, showMoment } from '../dates'
import { useDialog, useLoad } from '../hooks'
import { LoadError } from '../LoadError'
import { PageHeader } from '../PageHeader'
import { PasswordModal } from '../PasswordModal'
import { usePulse } from '../pulse'
import { useAction } from '../useAction'
import css from './Instagram.module.css'

type Connection = {
  connected: boolean
  username: string
  canPublish: boolean
  connectedAt: string | null
  connectedBy: string | null
  checkedAt: string | null
  problem: string | null
  problemAction: string | null
  accessLost: boolean
  quotaUsed: number | null
  quotaTotal: number
  /** Programadas para las próximas 24 horas. */
  upcoming: number
  /** Atrasadas que esperan una decisión. */
  waiting: number
  stoppedAt: string | null
  stoppedBy: string | null
}

export function Instagram() {
  const toast = useToast()
  const pulse = usePulse()
  const { running, run } = useAction()
  const { data: loaded, error, reload } = useLoad(() => api<Connection>('GET', '/instagram'))
  const [changed, setChanged] = useState<Connection>()
  const [token, setToken] = useState('')
  const connecting = useDialog<true>()
  const stopping = useDialog<true>()
  const data = changed ?? loaded

  const refresh = async () => {
    setChanged(await api<Connection>('GET', '/instagram'))
    await pulse.refresh()
  }
  const connect = () => {
    setToken('')
    connecting.show(true)
  }

  return (
    <>
      <PageHeader
        title="Conexión con Instagram"
        action={
          data?.connected && (
            <Button
              icon={RefreshCw}
              loading={running === 'check'}
              onClick={() => void run('check', async () => setChanged(await api<Connection>('POST', '/instagram/check')), 'Conexión comprobada')}
            >
              Comprobar ahora
            </Button>
          )
        }
      />
      <LoadError error={error} retry={reload} />
      {!data && !error && <Skeleton height="16rem" />}
      {data && (
        <>
          {data.stoppedAt && (
            <Notice
              tone="danger"
              title="Todas las publicaciones están detenidas"
              action={
                <Button
                  size="sm"
                  icon={Play}
                  loading={running === 'resume'}
                  onClick={() => void run('resume', () => api('POST', '/instagram/resume').then(refresh), 'Publicaciones reanudadas')}
                >
                  Reanudar
                </Button>
              }
            >
              {data.stoppedBy} las detuvo, {showMoment(data.stoppedAt)} Al reanudar, lo atrasado más de 2 horas espera una
              decisión.
            </Notice>
          )}
          {data.connected && data.problem && (
            <Notice tone={data.accessLost ? 'danger' : 'warn'} title={data.problem}>
              {data.problemAction}
            </Notice>
          )}
          {data.waiting > 0 && (
            <Notice tone="warn" title={data.waiting === 1 ? '1 publicación atrasada espera una decisión' : `${data.waiting} publicaciones atrasadas esperan una decisión`}>
              <Link to="/">Verlas en Inicio</Link>
            </Notice>
          )}
          <Columns>
            {data.connected ? (
              <Panel
                icon={AtSign}
                title={`@${data.username}`}
                action={
                  data.canPublish ? (
                    <Badge tone="ok" icon={CircleCheck}>Puede publicar</Badge>
                  ) : (
                    <Badge tone="danger" icon={CircleAlert}>No puede publicar</Badge>
                  )
                }
              >
                <div className={css.stack}>
                  <Details
                    items={[
                      { label: 'Última comprobación', value: data.checkedAt ? showAgo(data.checkedAt) : 'Todavía ninguna' },
                      { label: 'Conectada', value: data.connectedAt ? `${showMoment(data.connectedAt)}, por ${data.connectedBy}` : 'Sin datos' },
                      { label: 'Próximas 24 horas', value: data.upcoming === 1 ? '1 programada' : `${data.upcoming} programadas` },
                      {
                        label: 'Clave de acceso',
                        value: (
                          <span className={css.key}>
                            Guardada y cifrada
                            <Button size="sm" icon={KeyRound} onClick={connect}>
                              Reemplazar
                            </Button>
                          </span>
                        ),
                      },
                    ]}
                  />
                  {data.quotaUsed !== null && (
                    <Progress
                      label="Publicaciones usadas en 24 horas"
                      total={data.quotaTotal}
                      parts={[
                        { label: 'Usadas en 24 horas', value: data.quotaUsed, tone: 'accent' },
                        { label: 'Disponibles', value: Math.max(0, data.quotaTotal - data.quotaUsed), tone: 'neutral' },
                      ]}
                    />
                  )}
                </div>
              </Panel>
            ) : (
              <Notice
                tone="warn"
                title={`Falta conectar @${data.username}`}
                action={
                  <Button variant="primary" icon={KeyRound} onClick={connect}>
                    Conectar
                  </Button>
                }
              >
                Necesitas la clave de acceso que creaste en Meta. Mientras tanto puedes crear, aprobar y programar, pero nada se
                publicará.
              </Notice>
            )}
            {!data.stoppedAt && (
              <Panel icon={OctagonX} title="Botón de emergencia">
                <div className={css.stop}>
                  <p>Detiene todo lo programado hasta que alguien lo reanude. No borra nada y avisa al equipo.</p>
                  <Button variant="danger" icon={OctagonX} onClick={() => stopping.show(true)}>
                    Detener todo
                  </Button>
                </div>
              </Panel>
            )}
          </Columns>
        </>
      )}
      <PasswordModal
        eyebrow="Instagram"
        key={connecting.key}
        open={connecting.open}
        onClose={connecting.close}
        title={data?.connected ? 'Reemplazar la clave de acceso' : 'Conectar Instagram'}
        description={`Comprobaremos que sea de @${data?.username}. Se guarda cifrada y nadie podrá verla.`}
        confirmLabel={data?.connected ? 'Reemplazar clave' : 'Conectar'}
        onConfirm={async (password) => {
          setChanged(await api<Connection>('PUT', '/instagram/token', { token, password }))
          setToken('')
          connecting.close()
          toast({ title: 'Instagram conectado' })
          await pulse.refresh()
        }}
      >
        {(errorOf) => (
          <PasswordField
            label="Clave de acceso de Meta"
            autoComplete="off"
            value={token}
            onChange={(event) => setToken(event.target.value)}
            error={errorOf('token')}
          />
        )}
      </PasswordModal>
      <ConfirmModal
        eyebrow="Instagram"
        open={stopping.open}
        onClose={stopping.close}
        busy={running === 'stop'}
        title="¿Detener todas las publicaciones?"
        description="Nada saldrá en Instagram hasta que alguien las reanude. Avisaremos a todo el equipo."
        confirmLabel="Detener todo"
        onConfirm={() =>
          void run('stop', () => api('POST', '/instagram/stop').then(refresh), 'Publicaciones detenidas').then((ok) => ok && stopping.close())
        }
      />
    </>
  )
}
