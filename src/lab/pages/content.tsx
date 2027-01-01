import { Shapes } from 'lucide-react'
import { useState } from 'react'
import {
  CalendarGrid,
  CalendarItem,
  DropZone,
  MediaStrip,
  PostPreview,
  postStatus,
  SelectField,
  Filters,
  SearchField,
  TextDiff,
  Thumb,
  useToast,
  type StripItem,
} from '../../ui'
import type { LabPage } from '../page'
import { samplePosts } from '../samples'
import { Row, Specimen, Stack } from '../Specimen'

const picture = '/mindware.png'

function Pieces() {
  const toast = useToast()
  const [chosen, setChosen] = useState(0)
  const [items, setItems] = useState<StripItem[]>([
    { id: 'a', name: 'portada.png', src: picture },
    { id: 'b', name: 'detalle.png', src: picture },
    { id: 'c', name: 'video.mp4', video: true, progress: 0.6 },
    { id: 'd', name: 'roto.png', error: 'No pudimos leer este archivo.' },
  ])
  const move = (from: number, to: number) =>
    setItems((all) => {
      const next = [...all]
      next.splice(to, 0, ...next.splice(from, 1))
      return next
    })

  return (
    <>
      <Specimen title="Zona para soltar" note="Aquí no se sube nada: solo dice cuántos archivos elegiste.">
        <DropZone
          title="Suelta la carpeta del mes"
          hint="Con el Excel y las imágenes o videos."
          accept="image/*,video/*,.xlsx"
          folder
          onFiles={(files) => toast({ title: `Elegiste ${files.length} archivos` })}
        />
      </Specimen>
      <Specimen title="Piezas en orden" note="Arrástralas o usa sus flechas. Incluye una subiendo y una con error.">
        <MediaStrip
          label="Piezas de ejemplo"
          items={items}
          onMove={move}
          onRemove={(id) => setItems((all) => all.filter((item) => item.id !== id))}
        />
      </Specimen>
      <Specimen title="Solo miniaturas" note="Con `onSelect`: se elige una y sus acciones van junto a la pieza en grande.">
        <MediaStrip label="Miniaturas de ejemplo" items={items.slice(0, 2)} current={chosen} onSelect={setChosen} onMove={move} />
      </Specimen>
      <Specimen title="Miniatura">
        <Row>
          <Thumb src={picture} />
          <Thumb src={picture} pieces={3} />
          <Thumb src={picture} video />
          <Thumb />
        </Row>
      </Specimen>
    </>
  )
}

const Preview = () => (
  <>
    <Specimen title="Vista previa" plain>
      <PostPreview
        username="labsmindware"
        format="carrusel"
        caption={
          'Convertimos ideas en software real.\n\nEste texto de ejemplo es más largo que lo que Instagram enseña de entrada, así que se corta y ofrece ver el resto.\n\n#software'
        }
        pieces={[
          { id: '1', src: picture, alt: 'Logo de Mindware', ratio: 1 },
          { id: '2', src: picture, alt: 'Logo de Mindware', ratio: 1 },
        ]}
      />
    </Specimen>
    <Specimen title="Historia" note="Con `interaction`, se ve lo que se toca." plain>
      <PostPreview
        username="labsmindware"
        format="historia"
        caption=""
        interaction="Encuesta: Una sola / Perdí la cuenta"
        pieces={[{ id: '1', src: picture, alt: 'Logo de Mindware', ratio: 1 }]}
      />
    </Specimen>
  </>
)

const week = ['2027-01-03', '2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08', '2027-01-09']

function Week() {
  const toast = useToast()
  const [days, setDays] = useState<Record<string, string>>(
    Object.fromEntries(samplePosts.slice(0, 3).map((post) => [post.id, post.date.slice(0, 10)])),
  )
  return (
    <Specimen title="Una semana" note="Arrastra una publicación a otro día. El contenido es de ejemplo." plain>
      <CalendarGrid
        caption="Semana de ejemplo"
        days={week}
        today="2027-01-04"
        tall
        labels={{ '2027-01-04': 'Feriado, Reyes' }}
        onAdd={(day) => toast({ title: `Crear el ${day}` })}
        onMove={(id, day) => setDays((all) => ({ ...all, [id]: day }))}
        renderDay={(day) => (
          <>
            {samplePosts
              .filter((post) => days[post.id] === day)
              .map((post) => (
                <CalendarItem
                  key={post.id}
                  title={post.title}
                  time={post.date.slice(11)}
                  kind={(['imagen', 'carrusel', 'reel', 'historia'] as const)[samplePosts.indexOf(post) % 4]}
                  tone={postStatus[post.status].tone}
                  icon={postStatus[post.status].icon}
                  status={postStatus[post.status].label}
                  dragId={post.id}
                  onOpen={() => toast({ title: post.title })}
                />
              ))}
          </>
        )}
      />
    </Specimen>
  )
}

function Finding() {
  const [text, setText] = useState('')
  const [format, setFormat] = useState('')
  const found = samplePosts.filter(
    (post) => post.title.toLowerCase().includes(text.toLowerCase()) && (!format || post.format === format),
  )
  return (
    <Specimen title="Filtros" note={`Coinciden ${found.length} de ${samplePosts.length} publicaciones de ejemplo.`}>
      <Filters
        count={format ? 1 : 0}
        search={<SearchField label="Buscar" value={text} onChange={setText} />}
        onClear={
          text || format
            ? () => {
                setText('')
                setFormat('')
              }
            : undefined
        }
      >
        <SelectField
          compact
          icon={Shapes}
          label="Formato"
          value={format}
          onChange={setFormat}
          options={[
            { value: '', label: 'Todos' },
            ...['Imagen', 'Carrusel', 'Reel', 'Historia'].map((name) => ({ value: name, label: name })),
          ]}
        />
      </Filters>
    </Specimen>
  )
}

const Diff = () => (
  <Specimen title="Cambios de un texto">
    <Stack>
      <TextDiff
        before="Tu Excel ya es un sistema. Escríbenos hoy."
        after="Tu Excel ya es un sistema. Escríbenos y lo convertimos en una app."
      />
    </Stack>
  </Specimen>
)

export const content: LabPage[] = [
  {
    id: 'piezas',
    name: 'Archivos y piezas',
    intro: 'Para subir fotos y videos, ordenarlos y reconocerlos de un vistazo.',
    Demo: Pieces,
    rules: [
      'Soltar siempre tiene al lado un botón para elegir archivos.',
      'El orden se cambia arrastrando y también con botones.',
      'Cada archivo muestra su propio avance y su propio error.',
      'La miniatura señala si es un video o un carrusel.',
    ],
    avoid: ['Bloquear la pantalla mientras sube.', 'Un error general cuando falla un solo archivo.'],
    code: `<DropZone\n  title="Suelta la carpeta del mes"\n  accept="image/*,video/*"\n  folder\n  onFiles={subir}\n/>\n\n<MediaStrip\n  label="Piezas"\n  items={piezas}\n  onMove={mover}\n  onRemove={quitar}\n/>`,
  },
  {
    id: 'vista-previa',
    name: 'Vista previa',
    intro: 'Cómo quedará en Instagram, antes de aprobar o publicar.',
    Demo: Preview,
    rules: [
      'Acompaña siempre a quien escribe, revisa o publica.',
      'Usa las proporciones y el corte de texto que aplica Instagram.',
      'Una historia llena el alto: la cuenta va sobre la pieza y no hay texto.',
    ],
    avoid: ['Usarla como miniatura: para eso está Thumb.'],
    code: `<PostPreview\n  username="labsmindware"\n  format="carrusel"\n  caption={texto}\n  pieces={piezas}\n/>`,
  },
  {
    id: 'calendario',
    name: 'Calendario',
    intro: 'Publicaciones y lo planeado en su día.',
    Demo: Week,
    rules: [
      'El estado se dice con color, icono y palabras.',
      'El formato tiñe la tarjeta con `kind`: imagen azul, carrusel morado, reel rosa e historia turquesa.',
      'El nombre de un feriado va junto al número del día.',
      'Todo lo que se arrastra también se puede mover desde su detalle.',
      'Al pasar de mes o de semana, los días entran por el lado hacia el que se avanza.',
    ],
    avoid: ['Mostrar el texto completo de la publicación en la celda.'],
    code: `<CalendarGrid\n  caption="Enero de 2027"\n  days={dias}\n  today={hoy}\n  onMove={mover}\n  renderDay={(dia) => <CalendarItem … />}\n/>`,
  },
  {
    id: 'filtros',
    name: 'Filtros',
    intro: 'Reducen una lista sin salir de ella.',
    Demo: Finding,
    rules: [
      'Se aplican al momento y se guardan en la dirección, para compartir la vista.',
      '«Limpiar» aparece solo cuando hay alguno puesto.',
    ],
    avoid: ['Un botón de aplicar.', 'Más de seis filtros a la vez.'],
    code: `<Filters\n  count={puestos}\n  onClear={hayFiltros ? limpiar : undefined}\n  search={<SearchField label="Buscar" value={texto} onChange={setTexto} />}\n>\n  <SelectField compact label="Formato" … />\n</Filters>`,
  },
  {
    id: 'cambios',
    name: 'Cambios de texto',
    intro: 'Qué se quitó y qué se añadió entre dos versiones.',
    Demo: Diff,
    rules: ['Lo quitado va tachado y lo añadido subrayado, además del color.'],
    avoid: ['Usarlo con datos cortos, como una fecha: basta con el antes y el después.'],
    code: `<TextDiff before={anterior} after={nuevo} />`,
  },
]
