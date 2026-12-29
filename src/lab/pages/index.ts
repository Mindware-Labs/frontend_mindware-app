import type { LabPage } from '../page'
import { actions } from './actions'
import { app } from './app'
import { content } from './content'
import { data } from './data'
import { forms } from './forms'
import { foundations } from './foundations'
import { messages } from './messages'

export const groups: { name: string; pages: LabPage[] }[] = [
  { name: 'Fundamentos', pages: foundations },
  { name: 'Acciones', pages: actions },
  { name: 'Aplicación', pages: app },
  { name: 'Formularios', pages: forms },
  { name: 'Datos', pages: data },
  { name: 'Publicaciones', pages: content },
  { name: 'Mensajes', pages: messages },
]
