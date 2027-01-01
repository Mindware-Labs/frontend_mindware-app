import { CircleAlert, CircleCheck, CircleHelp, FileCheck, ImageOff, Images, TriangleAlert } from 'lucide-react'
import type { PostStatus } from '../../ui'
import type { Check, Format, Piece } from '../posts/post'

export type Import = {
  id: string
  name: string
  sheetName: string | null
  /** Calendario del que nació. Si se eliminó, queda solo su nombre. */
  calendarId: string | null
  calendar: string | null
  author: string
  createdAt: string
  savedAt: string | null
  undoneAt: string | null
  rows: number
  saved: number
}

export type Row = {
  id: string
  code: string
  title: string
  caption: string
  format: Format | null
  scheduledAt: string | null
  /** La fecha la propuso la app. */
  proposed: boolean
  /** Nombre, tal como venía en el Excel. */
  campaign: string
  alt: string
  /** Encuesta, pregunta o enlace de una historia. */
  interaction: string
  note: string
  media: Piece[]
  cover: string | null
  postId: string | null
  /** Lo planeado que completa, en la carga de un calendario. */
  plannedId: string | null
  /** Lo que llegó cuando ya había una pieza. */
  incoming: Piece[]
  /** La publicación que ya existe. Bloqueada, ya salió o está saliendo. */
  targetId: string | null
  targetStatus: PostStatus | null
  targetLocked: boolean
  state: 'lista' | 'aviso' | 'error' | 'guardada' | 'falta' | 'subida' | 'decidir'
  issues: Check[]
}

export type ImportDetail = {
  import: Import
  summary: {
    ready: number
    warned: number
    failed: number
    saved: number
    missing: number
    uploaded: number
    deciding: number
    /** De las que se pueden guardar, cuántas cambian una publicación que ya existe. */
    updates: number
  }
  /** Archivos que no se cargaron, con su motivo. Con `media`, se puede elegir a mano de quién es. */
  files: { path: string; problem: string; media?: string | null }[]
  rows: Row[]
}

export type Decision = { id: string; what: 'cambiar' | 'dejar' | 'sumar' }

/** Qué pasó con lo que se acaba de subir. */
export type Arrived = { applied: number; asking: number; same: number; left: number }

export type CalendarChoice = {
  id: string
  name: string
  startsOn: string
  endsOn: string
  /** Publicaciones e historias planeadas. */
  total: number
  filled: number
  /** Una carga con cosas sin guardar. */
  open: { id: string; author: string; createdAt: string } | null
}

export const rowStates = {
  lista: { label: 'Lista', tone: 'ok', icon: CircleCheck },
  aviso: { label: 'Con aviso', tone: 'warn', icon: TriangleAlert },
  error: { label: 'Con error', tone: 'danger', icon: CircleAlert },
  guardada: { label: 'Guardada', tone: 'accent', icon: FileCheck },
  falta: { label: 'Falta la pieza', tone: 'neutral', icon: ImageOff },
  subida: { label: 'Ya subida', tone: 'accent', icon: Images },
  decidir: { label: 'Por decidir', tone: 'warn', icon: CircleHelp },
} as const
