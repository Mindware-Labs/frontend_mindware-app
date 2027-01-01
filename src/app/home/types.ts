import type { Holiday, Planned, PlannedFormat } from '../calendar/planned'
import type { Campaign } from '../campaigns/campaign'
import type { Entry } from '../Diary'
import type { CalendarChoice } from '../imports/types'
import type { Format, PostSummary } from '../posts/post'

/** Lo planeado en el calendario que sigue sin publicación con fecha. */
export type Gap = { id: string; day: string; at: string | null; format: PlannedFormat; title: string; postId: string | null }

export type Draft = {
  id: string
  name: string
  format: Format
  thumb: string | null
  scheduledAt: string | null
  updatedAt: string
  /** Lo que pidió quien la devolvió. */
  comment: string | null
  returnedBy: string | null
}

export type HomeData = {
  failed: PostSummary[]
  late: PostSummary[]
  /** Sin aprobar y con menos de 24 horas, o con la hora ya pasada. */
  unapproved: PostSummary[]
  review: number
  connection: { connected: boolean; problem: string | null; problemAction: string | null; accessLost: boolean; stoppedAt: string | null }
  today: string
  week: PostSummary[]
  gaps: Gap[]
  next: PostSummary | null
  month: { published: number; scheduled: number; pending: number; missing: number }
  campaigns: Campaign[]
  mine: Draft[]
  activity: Entry[]
  /** Historias que se publican a mano esta semana. */
  stories: Planned[]
  holidays: Holiday[]
  /** Sin ellos, el Inicio se ve igual y no dice nada de calendarios. */
  calendars?: CalendarChoice[]
}
