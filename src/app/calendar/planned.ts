import { CircleDashed } from 'lucide-react'
import { showClock, showLongDay } from '../dates'
import { formats, type Format } from '../posts/post'

/** Una historia se planea aquí, pero la app todavía no las publica. */
export type PlannedFormat = Format | 'historia'
export type Scene = { moment: string; text: string; visual: string }

/** Lo que dice el Excel de un calendario sobre una publicación. */
export type Brief = {
  code: string
  day: string
  at: string | null
  format: PlannedFormat
  title: string
  concept: string
  details: { label: string; value: string }[]
  scenes: Scene[]
}

export type Planned = Brief & {
  id: string
  calendar: string
  postId: string | null
  /** Su publicación ya tiene fecha: en el calendario se ve ella. */
  postDated: boolean
}

export type Holiday = { day: string; label: string }

/** Calendario ya cargado. */
export type Loaded = {
  id: string
  name: string
  startsOn: string
  endsOn: string
  fileName: string
  planned: number
  author: string
  updatedAt: string
}

/** Una fila del Excel comparada con lo ya cargado. */
export type Compared = Omit<Brief, 'day' | 'format'> & {
  day: string | null
  format: PlannedFormat | null
  problems: string[]
  state: 'nueva' | 'cambia' | 'igual' | 'error'
  changes: string[]
  hasPost: boolean
}

export type Comparison = {
  name: string
  startsOn: string
  endsOn: string
  calendar: { id: string; name: string; updatedAt: string } | null
  rows: Compared[]
  missing: Planned[]
  holidays: Holiday[]
  warnings: string[]
}

export const plannedFormats = [...formats, { value: 'historia' as const, label: 'Historia', icon: CircleDashed }]
export const plannedFormat = (format: PlannedFormat) => plannedFormats.find(({ value }) => value === format)!

export const showWhen = ({ day, at }: { day: string | null; at: string | null }) =>
  `${day ? showLongDay(day) : 'Sin fecha'}, ${at ? showClock(at) : 'sin hora'}`
