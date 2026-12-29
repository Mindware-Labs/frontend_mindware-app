import type { ComponentType } from 'react'

export type LabPage = {
  id: string
  name: string
  intro: string
  Demo: ComponentType
  /** Reglas que cumple toda pantalla nueva. */
  rules: string[]
  avoid: string[]
  code?: string
}
