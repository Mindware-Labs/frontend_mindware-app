import { CalendarRange, ChartNoAxesColumn, LockKeyhole, Send, Target, UserRound } from 'lucide-react'
import { Link } from 'react-router'
import { Badge, Details, Panel, Progress, Stats, today } from '../../ui'
import { showDate, showDay, showFullDay } from '../dates'
import { Excerpt } from '../posts/Excerpt'
import { postUrl, type PostSummary } from '../posts/post'
import { showWhen } from '../posts/PostName'
import { progressOf, states, type Campaign } from './campaign'
import css from './Campaigns.module.css'

const count = (amount: number, one: string, many: string) => `${amount} ${amount === 1 ? one : many}`
const daysTo = (day: string) => Math.round((Date.parse(day) - Date.parse(today())) / 86_400_000)

/** Qué significa el estado para lo que está por salir. */
function meaning({ state, pauseHoldsPosts, closedAt }: Campaign) {
  if (state === 'en_pausa') return pauseHoldsPosts ? 'Lo programado no sale hasta reanudarla' : 'Lo programado sale igual'
  if (state === 'cerrada') return closedAt ? `Se cerró ${/^\d/.test(showDate(closedAt)) ? 'el ' : ''}${showDate(closedAt)}` : undefined
  return state === 'activa' ? 'Lo programado sale en su fecha' : 'Todavía no llega su primer día'
}

/** Cuánto falta para que empiece o termine. */
function timeLeft({ state, startsOn, endsOn }: Campaign) {
  const start = daysTo(startsOn)
  const end = daysTo(endsOn)
  if (state === 'cerrada' || end < 0) return `Terminaba el ${showFullDay(endsOn)}`
  if (start > 0) return start === 1 ? 'Empieza mañana' : `Empieza en ${start} días`
  return end === 0 ? 'Hoy es el último día' : end === 1 ? 'Queda 1 día' : `Quedan ${end} días`
}

/** La campaña de un vistazo, de lo más urgente a lo que se consulta de vez en cuando. */
export function CampaignSummary({ campaign, posts }: { campaign: Campaign; posts: PostSummary[] }) {
  'use no memo' // Lee el reloj: tiene que calcularse otra vez en cada pintada.
  const { target, total, published, failed, inReview, message, link, notes } = campaign
  const state = states[campaign.state]
  const open = campaign.state !== 'cerrada'
  const held = campaign.pausedAt !== null && campaign.pauseHoldsPosts
  const goal = target ?? total
  // Llegan por orden de fecha.
  const next = posts.find(({ status }) => status === 'programada')
  const undated = posts.filter(({ status, scheduledAt }) => status !== 'publicada' && !scheduledAt).length

  return (
    <>
      <Stats
        compact
        items={[
          { label: 'Estado', value: state.label, icon: state.icon, tone: state.tone, detail: meaning(campaign) },
          {
            label: 'Fechas',
            value: `${showDay(campaign.startsOn)} al ${showDay(campaign.endsOn)}`,
            icon: CalendarRange,
            detail: timeLeft(campaign),
          },
          {
            label: 'Publicadas',
            value: total || target ? `${published} de ${goal}` : 'Ninguna',
            icon: Send,
            detail: target ? 'De la meta' : 'De las que tiene',
          },
          {
            label: 'Responsable',
            value: campaign.owner ?? 'Nadie',
            icon: UserRound,
            detail: campaign.owner ? 'Lleva la campaña' : open ? 'Se elige en «Editar»' : undefined,
          },
        ]}
      />
      <div className={css.sheet} data-cascade>
        <div className={css.why}>
          <Panel icon={Target} title="Objetivo">
            <div className={css.form}>
              <p className={css.goal}>{campaign.goal}</p>
              {(message || link) && (
                <Details
                  strong
                  items={[
                    ...(message ? [{ label: 'Mensaje principal', value: <span className={css.lined}>{message}</span> }] : []),
                    ...(link
                      ? [
                          {
                            label: 'Enlace',
                            value: (
                              <a href={link} target="_blank" rel="noreferrer">
                                {link}
                              </a>
                            ),
                          },
                        ]
                      : []),
                  ]}
                />
              )}
            </div>
          </Panel>
          {notes && (
            <Excerpt
              icon={LockKeyhole}
              title="Notas"
              name={campaign.name}
              description="Solo las ve el equipo."
              text={notes}
              action={<Badge>Solo el equipo</Badge>}
            />
          )}
        </div>
        <Panel icon={ChartNoAxesColumn} title={open ? 'Avance y qué sigue' : 'Avance'}>
          <div className={css.form}>
            <Progress label={campaign.name} parts={progressOf(campaign)} total={target ?? undefined} />
            <Details
              strong
              items={[
                ...(failed > 0 ? [{ label: 'No salieron', value: `${count(failed, 'publicación', 'publicaciones')}. Ábrelas para reintentar.` }] : []),
                ...(open
                  ? [
                      {
                        label: 'Próxima en salir',
                        value: next ? (
                          <>
                            <Link to={postUrl(next.id)}>{next.name}</Link>
                            <br />
                            <span className={css.muted}>{held ? 'Detenida hasta reanudar la campaña' : showWhen(next)}</span>
                          </>
                        ) : (
                          'No hay ninguna programada'
                        ),
                      },
                    ]
                  : []),
                ...(open && inReview > 0
                  ? [{ label: 'Por aprobar', value: <Link to="/aprobaciones">{count(inReview, 'publicación', 'publicaciones')}</Link> }]
                  : []),
                ...(open && undated > 0 ? [{ label: 'Sin fecha', value: count(undated, 'publicación', 'publicaciones') }] : []),
                {
                  label: 'Meta',
                  value: !target
                    ? 'Sin meta'
                    : total >= target
                      ? `Ya tiene las ${target} publicaciones`
                      : open
                        ? `${target - total === 1 ? 'Falta 1' : `Faltan ${target - total}`} por crear o añadir, de ${target}`
                        : `Tuvo ${total} de ${target}`,
                },
              ]}
            />
          </div>
        </Panel>
      </div>
    </>
  )
}
