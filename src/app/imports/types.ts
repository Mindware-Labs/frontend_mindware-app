import { CircleAlert, CircleCheck, TriangleAlert, FileCheck } from 'lucide-react'
import type { Check, Format, Piece } from '../posts/post'

export type Import = {
  id: string
  name: string
  sheetName: string | null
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
  note: string
  media: Piece[]
  cover: string | null
  postId: string | null
  state: 'lista' | 'aviso' | 'error' | 'guardada'
  issues: Check[]
}

export type ImportDetail = {
  import: Import
  summary: { ready: number; warned: number; failed: number; saved: number }
  /** Archivos que no se cargaron, con su motivo. */
  files: { path: string; problem: string }[]
  rows: Row[]
}

export const rowStates = {
  lista: { label: 'Lista', tone: 'ok', icon: CircleCheck },
  aviso: { label: 'Con aviso', tone: 'warn', icon: TriangleAlert },
  error: { label: 'Con error', tone: 'danger', icon: CircleAlert },
  guardada: { label: 'Guardada', tone: 'accent', icon: FileCheck },
} as const
