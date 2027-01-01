import { AtSign, CalendarClock, Gauge, Hourglass, KeyRound, ListTodo, OctagonX, Play, RefreshCw, Send, Unplug, type LucideIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Button, ButtonLink, ConfirmModal, Details, EmptyState, Panel, PasswordField, Skeleton, Stats, Thumb, useToast } from '../../ui'
import { api } from '../api'
import { showAgo, showMoment, showSlot } from '../dates'
import home from '../home/Home.module.css'
import { useDialog, useLoad } from '../hooks'
import { LoadError } from '../LoadError'
import { PageHeader } from '../PageHeader'
import { PasswordModal } from '../PasswordModal'
import { formatName, postUrl, thumbUrl, type PostSummary } from '../posts/post'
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

/** Cuántas de las próximas se ven: las que caben al lado de la cuenta. */
const SHOWN = 5

export function Instagram() {
  const toast = useToast()
  const pulse = usePulse()
  const { running, run } = useAction()
  const { data: loaded, error, reload } = useLoad(() => api<Connection>('GET', '/instagram'))
  const posts = useLoad(() => api<PostSummary[]>('GET', '/posts?status=programada'))
  const [changed, setChanged] = useState<Connection>()
  const [token, setToken] = useState('')
  const connecting = useDialog<true>()
  const stopping = useDialog<true>()
  const data = changed ?? loaded

  const refresh = async () => {
    setChanged(await api<Connection>('GET', '/instagram'))
    await pulse.refresh()
  }
  const check = () => run('check', async () => setChanged(await api<Connection>('POST', '/instagram/check')), 'Conexión comprobada')
  const connect = () => {
    setToken('')
    connecting.show(true)
  }

  const scheduled = (posts.data ?? [])
    .filter(({ scheduledAt }) => scheduledAt)
    .toSorted((a, b) => Date.parse(a.scheduledAt!) - Date.parse(b.scheduledAt!))

  const problems: { id: string; tone: 'danger' | 'warn'; icon: LucideIcon; title: string; detail: ReactNode; action: ReactNode }[] = []
  if (data?.stoppedAt) {
    problems.push({
      id: 'detenidas',
      tone: 'danger',
      icon: OctagonX,
      title: 'Todas las publicaciones están detenidas',
      detail: `Las detuvo ${data.stoppedBy}, ${showMoment(data.stoppedAt)} Al reanudar, lo atrasado más de 2 horas espera una decisión.`,
      action: (
        <Button
          size="sm"
          icon={Play}
          loading={running === 'resume'}
          onClick={() => void run('resume', () => api('POST', '/instagram/resume').then(refresh), 'Publicaciones reanudadas')}
        >
          Reanudar
        </Button>
      ),
    })
  }
  if (data?.connected && data.problem) {
    problems.push({
      id: 'conexion',
      tone: data.accessLost ? 'danger' : 'warn',
      icon: Unplug,
      title: data.problem,
      detail: data.problemAction,
      action: data.accessLost && (
        <Button size="sm" icon={KeyRound} onClick={connect}>
          Reemplazar clave
        </Button>
      ),
    })
  }
  if (data && data.waiting > 0) {
    problems.push({
      id: 'atrasadas',
      tone: 'warn',
      icon: Hourglass,
      title: data.waiting === 1 ? '1 publicación atrasada espera una decisión' : `${data.waiting} publicaciones atrasadas esperan una decisión`,
      detail: 'Elige si salen ya o en otra fecha.',
      action: (
        <ButtonLink size="sm" to="/">
          Verlas en Inicio
        </ButtonLink>
      ),
    })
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
              onClick={() => void check()}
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
          <Status data={data} next={scheduled[0]} />
          {problems.length > 0 && (
            <Panel icon={ListTodo} title="Por resolver">
              <ul className={home.items}>
                {problems.map(({ id, tone, icon: Icon, title, detail, action }) => (
                  <li key={id}>
                    <span className={home.mark} data-tone={tone} aria-hidden>
                      <Icon size={16} />
                    </span>
                    <div>
                      <p className={home.title}>{title}</p>
                      <p>{detail}</p>
                    </div>
                    <div className={home.actions}>{action}</div>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
          <div className={home.columns} data-cascade>
            <Panel
              icon={Send}
              title="Próximas en salir"
              action={
                scheduled.length > SHOWN && <Link to="/publicaciones?estado=programada">Ver las {scheduled.length}</Link>
              }
            >
              {posts.error ? (
                <LoadError error={posts.error} retry={posts.reload} />
              ) : !posts.data ? (
                <Skeleton height="12rem" />
              ) : scheduled.length ? (
                <ul className={home.items}>
                  {scheduled.slice(0, SHOWN).map((post) => (
                    <li key={post.id}>
                      <Thumb src={thumbUrl(post.thumb)} video={post.format === 'reel'} pieces={post.pieces} />
                      <div>
                        <p className={home.title}>
                          <Link to={postUrl(post.id)}>{post.name}</Link>
                        </p>
                        <p>{formatName(post.format)}</p>
                      </div>
                      <time dateTime={post.scheduledAt!} className={css.when}>
                        {showSlot(post.scheduledAt!)}
                      </time>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState icon={CalendarClock} title="Nada programado">
                  Al aprobar una publicación con fecha, aparece aquí.
                </EmptyState>
              )}
            </Panel>
            <Panel icon={AtSign} title="Cuenta y clave">
              {data.connected ? (
                <div className={css.account}>
                  <Details
                    items={[
                      { label: 'Cuenta', value: `@${data.username}` },
                      { label: 'Conectada', value: data.connectedAt ? showMoment(data.connectedAt) : 'Sin datos' },
                      { label: 'Por', value: data.connectedBy ?? 'Sin datos' },
                      {
                        label: 'Clave',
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
                  {!data.stoppedAt && (
                    <div className={css.stop}>
                      <div>
                        <h4>Parada de emergencia</h4>
                        <p>Nada sale hasta que alguien lo reanude. No borra nada y avisa al equipo.</p>
                      </div>
                      <Button variant="danger" icon={OctagonX} onClick={() => stopping.show(true)}>
                        Detener todo
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                <EmptyState
                  icon={KeyRound}
                  title={`Falta conectar @${data.username}`}
                  action={
                    <Button variant="primary" icon={KeyRound} onClick={connect}>
                      Conectar
                    </Button>
                  }
                >
                  Necesitas la clave de acceso que creaste en Meta. Mientras tanto puedes crear, aprobar y programar, pero nada se
                  publicará.
                </EmptyState>
              )}
            </Panel>
          </div>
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

/** Lo que se quiere saber al entrar: ¿puede publicar?, ¿qué sale ahora?, ¿cuánto sale hoy?, ¿cabe? */
function Status({ data, next }: { data: Connection; next?: PostSummary }) {
  'use no memo' // Lee el reloj: tiene que calcularse otra vez en cada pintada.
  const [state, tone] = data.stoppedAt
    ? (['Detenido', 'danger'] as const)
    : !data.connected
      ? (['Sin conectar', 'danger'] as const)
      : !data.canPublish
        ? (['No puede publicar', 'danger'] as const)
        : data.problem
          ? (['Con problemas', 'warn'] as const)
          : (['Puede publicar', 'ok'] as const)
  return (
    <Stats
      compact
      items={[
        {
          label: 'Estado',
          value: state,
          icon: tone === 'ok' ? Play : Unplug,
          tone,
          detail: data.checkedAt ? `Comprobado: ${showAgo(data.checkedAt).toLowerCase()}` : 'Sin comprobar todavía',
        },
        {
          label: 'Próxima en salir',
          value: next ? showSlot(next.scheduledAt!) : 'Ninguna programada',
          icon: Send,
          tone: next ? 'accent' : 'neutral',
          detail: next?.name ?? 'Aprueba una para programarla',
          to: next && postUrl(next.id),
        },
        {
          label: 'Próximas 24 horas',
          value: data.upcoming ? `${data.upcoming} ${data.upcoming === 1 ? 'programada' : 'programadas'}` : 'Ninguna',
          icon: CalendarClock,
          tone: data.upcoming ? 'accent' : 'neutral',
          detail: 'Salen solas a su hora',
        },
        {
          label: 'Límite de Instagram',
          value: data.quotaUsed === null ? 'Sin datos' : `${data.quotaUsed} de ${data.quotaTotal}`,
          icon: Gauge,
          detail: 'Publicadas en 24 horas',
        },
      ]}
    />
  )
}
