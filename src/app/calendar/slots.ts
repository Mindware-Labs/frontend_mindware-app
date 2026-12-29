import type { Format } from '../posts/post'

/** Espacio de un día concreto, según el plan general o el de una campaña. */
export type Slot = {
  day: string
  at: string
  campaignId: string | null
  campaign: string | null
  format: Format | null
  topic: string
  state: 'falta' | 'en_camino' | 'cubierto'
  postId: string | null
}

/** Espacio que se repite cada semana. El lunes es 1. */
export type Rule = { weekday: number; at: string; format: Format | null; topic: string }

export const weekdays = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
