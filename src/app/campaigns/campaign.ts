import { CircleCheck, Clock, Pause, Play } from 'lucide-react'
import type { ProgressPart } from '../../ui'

export type Campaign = {
  id: string
  name: string
  goal: string
  startsOn: string
  endsOn: string
  ownerId: string | null
  owner: string | null
  link: string
  message: string
  notes: string
  target: number | null
  pausedAt: string | null
  /** La pausa también detiene lo programado. */
  pauseHoldsPosts: boolean
  closedAt: string | null
  state: 'por_empezar' | 'activa' | 'en_pausa' | 'cerrada'
  drafts: number
  inReview: number
  approved: number
  scheduled: number
  published: number
  failed: number
  total: number
}

export const states = {
  activa: { label: 'Activa', tone: 'ok', icon: Play },
  por_empezar: { label: 'Por empezar', tone: 'accent', icon: Clock },
  en_pausa: { label: 'En pausa', tone: 'warn', icon: Pause },
  cerrada: { label: 'Cerrada', tone: 'neutral', icon: CircleCheck },
} as const

export const progressOf = (campaign: Campaign): ProgressPart[] => [
  { label: 'Publicadas', value: campaign.published, tone: 'ok' },
  { label: 'Programadas', value: campaign.scheduled, tone: 'accent' },
  { label: 'En revisión', value: campaign.inReview, tone: 'warn' },
  { label: 'Pendientes', value: campaign.drafts + campaign.approved + campaign.failed, tone: 'neutral' },
]
