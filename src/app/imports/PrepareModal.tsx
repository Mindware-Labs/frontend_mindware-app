import { ArrowLeft, Check, Copy, Download, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { Button, ButtonLink, Modal, Slide } from '../../ui'
import { api } from '../api'
import { ConvertView, useConvert, type ConvertStep } from '../calendar/Convert'
import type { Planned } from '../calendar/planned'
import { useLoad } from '../hooks'
import { FolderHelp, NamesHelp } from './PrepareGuide'
import { folderPrompt, namesPrompt } from './prompts'
import type { CalendarChoice } from './types'

export type Way = 'calendario' | 'carpeta'
/** De dónde sale la carga, dicho en el título. */
export const wayTitle = (way: Way) => `Carga masiva a partir de ${way === 'calendario' ? 'un calendario' : 'una carpeta'}`

export type Part = 'explicacion' | 'convertir'

export const FOLDER_TEMPLATE = '/plantilla-calendario.xlsx'

/** Las publicaciones del calendario, para que el prompt ya las lleve. Sin ellas, pide adjuntar el Excel. */
async function plannedIn(calendar: CalendarChoice) {
  const { name, startsOn, endsOn } = calendar
  const { planned } = await api<{ planned: Planned[] }>('GET', `/calendar?from=${startsOn}&to=${endsOn}`)
  return planned.filter((item) => item.calendar === name && item.format !== 'historia' && item.day >= startsOn && item.day <= endsOn)
}

const last: ConvertStep = {
  title: 'Revisa lo que te devuelva',
  text: 'Descomprime el .zip y súbelo aquí. Verás los errores antes de guardar.',
  points: ['Que cada archivo esté en su publicación', 'Que no falte ni sobre ninguno', 'Lo que la IA dice que no reconoció'],
}

/** Cómo preparar los archivos de una carga: explicado de principio a fin o hecho con una inteligencia artificial. */
export function PrepareModal({
  way,
  start,
  calendar,
  open,
  onClose,
}: {
  way: Way
  start: Part
  calendar?: CalendarChoice
  open: boolean
  onClose: () => void
}) {
  const [part, setPart] = useState(start)
  // Hacia dónde se fue la última vez, para que lo nuevo entre por ese lado.
  const [turn, setTurn] = useState(0)
  const names = way === 'calendario'
  const { data: rows, error } = useLoad(async () => (names && calendar ? plannedIn(calendar) : []))
  const listed = rows?.length ? rows : undefined
  const waiting = names && !rows && !error
  const prompt = names ? namesPrompt(calendar?.name ?? '', listed) : folderPrompt
  const convert = useConvert(prompt)
  const converting = part === 'convertir'

  const go = (next: Part) => {
    setTurn(next === 'convertir' ? 1 : -1)
    setPart(next)
    convert.setShown(false)
  }

  const steps: ConvertStep[] = names
    ? [
        {
          title: 'Copia el prompt',
          text: listed ? `Ya lleva las ${listed.length} publicaciones de ${calendar!.name.toLowerCase()}. No tienes que cambiarle nada.` : 'Lleva todas las reglas de los nombres. No tienes que cambiarle nada.',
          points: ['Cómo se nombra cada formato', listed ? 'El código, la fecha y el título de cada publicación' : 'Qué archivos valen'],
        },
        {
          title: 'Pégalo en la inteligencia artificial que uses',
          text: 'En el mismo mensaje, adjunta:',
          points: [...(listed ? [] : ['El Excel de tu calendario']), 'Tus fotos y videos', 'Si pesan mucho, la lista de sus nombres o una captura de la carpeta'],
        },
        last,
      ]
    : [
        {
          title: 'Copia el prompt',
          text: 'Lleva todas las reglas de la carpeta. No tienes que cambiarle nada.',
          points: ['Cómo se llaman las carpetas y los archivos', 'Qué va en cada columna del Excel'],
        },
        {
          title: 'Pégalo en la inteligencia artificial que uses',
          text: 'En el mismo mensaje, adjunta:',
          points: ['La plantilla, sin llenar', 'Tus textos y fechas: Word, PDF, una imagen u otro Excel', 'Tus fotos y videos, o la lista de sus nombres'],
        },
        last,
      ]

  return (
    <Modal
      eyebrow={wayTitle(way)}
      open={open}
      onClose={onClose}
      size={!converting ? 'lg' : convert.shown ? 'xl' : 'ml'}
      stage={`${part} ${convert.shown}`}
      title={converting ? 'Convertir con IA' : names ? 'Cómo nombrar los archivos' : 'Cómo va la carpeta'}
      description={
        converting
          ? names
            ? 'Una IA les pone a tus fotos y videos el nombre que necesitan.'
            : 'Una IA arma la carpeta del mes con lo que ya tienes.'
          : names
            ? 'Cada archivo lleva el código que su publicación tiene en el calendario. Así sabemos de cuál es.'
            : 'Un Excel con los textos y una subcarpeta por publicación.'
      }
      footnote={
        <Button icon={converting ? ArrowLeft : Sparkles} onClick={() => go(converting ? 'explicacion' : 'convertir')}>
          {converting ? 'Ver explicación' : 'Convertir con IA'}
        </Button>
      }
      footer={
        <>
          <Button onClick={onClose}>Cerrar</Button>
          {!names && (
            <ButtonLink to={FOLDER_TEMPLATE} external variant={converting ? 'secondary' : 'primary'} icon={Download}>
              Descargar plantilla
            </ButtonLink>
          )}
          {converting && (
            <Button variant="primary" icon={convert.copied ? Check : Copy} loading={waiting} onClick={() => void convert.copy()}>
              {convert.copied ? 'Prompt copiado' : 'Copiar prompt'}
            </Button>
          )}
        </>
      }
    >
      <Slide view={part} turn={turn}>
        {converting ? <ConvertView {...convert} steps={steps} /> : names ? <NamesHelp calendar={error || (rows && !listed) ? undefined : calendar?.name} rows={rows} /> : <FolderHelp />}
      </Slide>
    </Modal>
  )
}
