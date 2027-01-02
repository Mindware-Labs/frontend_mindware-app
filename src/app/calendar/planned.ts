import { showClock, showLongDay } from '../dates'
import type { Format } from '../posts/post'

export type Scene = { moment: string; text: string; visual: string }

/** Lo que dice el Excel de un calendario sobre una publicación. */
export type Brief = {
  code: string
  day: string
  at: string | null
  format: Format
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

/** El texto que se publicará. Vale con los mismos títulos que en `calendar_sheet.rs`. */
export const captionOf = ({ format, details }: Brief) =>
  format === 'historia'
    ? ''
    : (details.find(({ label }) =>
        ['caption', 'texto', 'texto de la publicacion'].includes(
          label.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase(),
        ),
      )?.value ?? '')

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
  format: Format | null
  problems: string[]
  state: 'nueva' | 'cambia' | 'igual' | 'error'
  changes: Change[]
  hasPost: boolean
  /** Lo que pasa con su publicación, si ya existe. Solo al editar. */
  steps: Step[]
  /** Lo que no llega a su publicación, y por qué. */
  note: string | null
  /** Otras a la misma hora. */
  meets: string[]
  revision: number | null
}

export type Change = { label: string; before: string; after: string }

/** Un cambio en una publicación que ya existe. Con `clash`, choca y decide una persona. */
export type Step = Change & { clash: string | null }

export const clashes = ({ steps }: Compared) => steps.filter(({ clash }) => clash)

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

export const showWhen = ({ day, at }: { day: string | null; at: string | null }) =>
  `${day ? showLongDay(day) : 'Sin fecha'}, ${at ? showClock(at) : 'sin hora'}`
