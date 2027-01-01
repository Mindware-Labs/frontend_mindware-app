import { BookOpen, CalendarClock, CalendarPlus, Images, Route, RotateCcw } from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  Badge,
  Button,
  Chapters,
  ConfirmModal,
  DateField,
  EmptyState,
  Modal,
  Notice,
  Panel,
  SelectField,
  Skeleton,
  Slide,
  Stepper,
  Steps,
  TimeField,
  today,
  useToast,
  type Step,
} from '../../ui'
import type { LabPage } from '../page'
import { Row, Specimen, Stack } from '../Specimen'

const parts = ['Piezas', 'Texto', 'Organización']

function Reading() {
  const [current, setCurrent] = useState(0)
  return (
    <Specimen title="Algo para leer, por temas" note="Todos miden lo mismo que el más alto. El contenido es de ejemplo." plain>
      <Chapters
        label="Temas de ejemplo"
        current={current}
        onChange={setCurrent}
        chapters={[
          { title: 'Qué es', icon: BookOpen, content: <Panel icon={BookOpen} title="Qué es">Una explicación corta.</Panel> },
          { title: 'Cómo se publica', icon: Route, content: <Panel icon={Route} title="Cómo se publica">Otra explicación corta.</Panel> },
        ]}
      />
    </Specimen>
  )
}

function Guided() {
  const [{ step, turn }, setView] = useState({ step: 0, turn: 0 })
  return (
    <Specimen title="Formulario por pasos" note="Se puede ir a cualquiera. El contenido de cada paso es de ejemplo." plain>
      <Stack>
        <Stepper
          label="Pasos de ejemplo"
          steps={parts.map((title, index) => ({ title, state: index === 0 ? 'done' : index === 1 ? 'problem' : undefined }))}
          current={step}
          onChange={(to) => setView({ step: to, turn: Math.sign(to - step) })}
        />
        <Slide view={step} turn={turn}>
          <Panel icon={Images} title={parts[step]!}>
            Los campos de este paso.
          </Panel>
        </Slide>
      </Stack>
    </Specimen>
  )
}

function Modals() {
  const toast = useToast()
  const [open, setOpen] = useState<'programar' | 'eliminar' | null>(null)
  const [busy, setBusy] = useState(false)
  const [campaign, setCampaign] = useState('presentacion')
  const [date, setDate] = useState('2027-01-06')
  const [time, setTime] = useState('12:30')
  const close = () => setOpen(null)

  useEffect(() => {
    if (!busy) return
    const timer = setTimeout(() => {
      setBusy(false)
      setOpen(null)
      toast({ title: 'Publicación eliminada' })
    }, 1200)
    return () => clearTimeout(timer)
  }, [busy, toast])

  return (
    <>
      <Specimen title="Con formulario" note="Para completar una tarea corta sin cambiar de pantalla.">
        <Button variant="primary" icon={CalendarClock} onClick={() => setOpen('programar')}>
          Programar publicación
        </Button>
      </Specimen>
      <Specimen title="Confirmación" note="Solo para lo que no se puede deshacer. El foco empieza en Cancelar.">
        <Button onClick={() => setOpen('eliminar')}>Eliminar publicación</Button>
      </Specimen>

      <Modal
        open={open === 'programar'}
        onClose={close}
        eyebrow="Calendario"
        title="Programar publicación"
        description="Saldrá sola en @labsmindware. Puedes moverla o cancelarla hasta ese momento."
        footnote="Hora de República Dominicana"
        footer={
          <>
            <Button onClick={close}>Cancelar</Button>
            <Button
              variant="primary"
              onClick={() => {
                close()
                toast({ title: 'Publicación programada', detail: 'Es una prueba: no se envió nada a Instagram.' })
              }}
            >
              Programar
            </Button>
          </>
        }
      >
        <SelectField
          label="Campaña"
          options={[
            { value: 'presentacion', label: 'Presentación de enero' },
            { value: 'procesos', label: 'Procesos que viven en Excel' },
          ]}
          value={campaign}
          onChange={setCampaign}
        />
        <DateField label="Fecha" min={today()} value={date} onChange={setDate} />
        <TimeField label="Hora" value={time} onChange={setTime} />
        <Notice tone="warn" title="Ya hay otra publicación ese día">
          «Qué preguntar antes de pedir una app» sale a las 9:00.
        </Notice>
      </Modal>

      <ConfirmModal
        open={open === 'eliminar'}
        onClose={close}
        busy={busy}
        title="¿Eliminar «Tu Excel ya es un sistema»?"
        description="Se borrarán el texto y las 5 imágenes. No se puede deshacer."
        confirmLabel={busy ? 'Eliminando…' : 'Eliminar publicación'}
        onConfirm={() => setBusy(true)}
      />
    </>
  )
}

function Notices() {
  const toast = useToast()
  return (
    <>
      <Specimen title="Avisos fijos" note="Se quedan junto a lo que afectan hasta que se resuelve.">
        <Stack>
          <Notice
            tone="danger"
            title="No se pudo publicar «Pedidos que se pierden en WhatsApp»"
            action={
              <Button size="sm" icon={RotateCcw}>
                Reintentar
              </Button>
            }
          >
            Instagram no pudo descargar la imagen 3. Vuelve a cargarla y reintenta.
          </Notice>
          <Notice tone="warn" title="2 piezas no tienen texto">
            Puedes aprobarlas así o añadirlo antes.
          </Notice>
          <Notice tone="ok" title="Las 12 piezas están listas para revisar" />
          <Notice title="Los cambios vuelven la pieza a borrador">Tendrás que aprobarla otra vez.</Notice>
        </Stack>
      </Specimen>
      <Specimen title="Avisos breves" note="Confirman algo que acabas de hacer y se van solos. Los errores se quedan.">
        <Row>
          <Button
            onClick={() => toast({ title: 'Publicación programada', detail: 'Miércoles 6 de enero, 12:30 p. m.' })}
          >
            Mostrar confirmación
          </Button>
          <Button
            onClick={() =>
              toast({ tone: 'danger', title: 'No se guardaron los cambios', detail: 'Revisa la conexión y reintenta.' })
            }
          >
            Mostrar error
          </Button>
        </Row>
      </Specimen>
    </>
  )
}

const stages = [
  { title: 'Revisar la pieza', detail: 'Texto, formato y tamaño', meta: '0.2 s' },
  { title: 'Enviar las imágenes', detail: '5 imágenes del carrusel', meta: '3.1 s' },
  { title: 'Preparar en Instagram', detail: 'Instagram procesa el carrusel', meta: '6.4 s' },
  { title: 'Publicar', detail: 'En @labsmindware', meta: '0.8 s' },
]

function Progress() {
  // -1: sin empezar. Al llegar al total, terminó.
  const [at, setAt] = useState(-1)
  const [fails, setFails] = useState(false)
  const failed = fails && at === 2
  const running = at >= 0 && at < stages.length && !failed

  useEffect(() => {
    if (!running) return
    const timer = setTimeout(() => setAt(at + 1), 1100)
    return () => clearTimeout(timer)
  }, [at, running])

  const steps = stages.map(({ title, detail, meta }, index): Step => {
    if (index < at) return { title, detail, meta, state: 'done' }
    if (index > at) return { title, detail, state: 'waiting' }
    if (failed) return { title, detail: 'Instagram rechazó la imagen 3: debe ser JPEG.', state: 'failed' }
    return { title, detail, meta: 'En curso', state: 'active' }
  })

  const start = (withError: boolean) => {
    setFails(withError)
    setAt(0)
  }

  const status = failed ? (
    <Badge tone="danger">Detenida</Badge>
  ) : running ? (
    <Badge tone="accent">En curso</Badge>
  ) : at < 0 ? (
    <Badge>Sin empezar</Badge>
  ) : (
    <Badge tone="ok">Publicada</Badge>
  )

  return (
    <Specimen title="Publicar una pieza" note="Simulación: no se conecta con Instagram." plain>
      <Stack>
        <Panel title="Tu Excel ya es un sistema" action={status}>
          <Steps label="Progreso de la publicación" steps={steps} />
        </Panel>
        <Panel title="En una línea, con row">
          <Steps
            row
            label="Recorrido de ejemplo"
            steps={[
              { title: 'Creada', detail: 'Ana Pérez, ayer', state: 'done' },
              { title: 'Aprobada', detail: 'Luis Gil, hoy', state: 'done' },
              { title: 'Publicación', detail: 'Sin fecha', state: 'waiting' },
            ]}
          />
        </Panel>
        <Row>
          <Button variant="primary" loading={running} onClick={() => start(false)}>
            {running ? 'Simulando…' : 'Simular publicación'}
          </Button>
          <Button disabled={running} onClick={() => start(true)}>
            Simular un error
          </Button>
        </Row>
      </Stack>
    </Specimen>
  )
}

const Empty = () => (
  <>
    <Specimen title="Sin contenido" note="Explica qué falta y ofrece el siguiente paso." plain>
      <Panel title="Enero de 2027">
        <EmptyState
          icon={Images}
          title="Todavía no hay publicaciones"
          action={
            <Button variant="primary" icon={CalendarPlus}>
              Crear publicación
            </Button>
          }
        >
          Crea la primera o carga las piezas del mes de una vez.
        </EmptyState>
      </Panel>
    </Specimen>
    <Specimen title="Cargando" note="Dibuja la forma de lo que va a aparecer.">
      <Stack>
        <Skeleton width="45%" height="1.25rem" />
        <Skeleton />
        <Skeleton width="92%" />
        <Skeleton width="68%" />
      </Stack>
    </Specimen>
  </>
)

export const messages: LabPage[] = [
  {
    id: 'modales',
    name: 'Modales',
    intro: 'Para crear, editar o decidir algo sin perder de vista la pantalla en la que estabas.',
    Demo: Modals,
    rules: [
      'El título nombra la tarea; el botón la repite.',
      'Cierra con Escape, la equis o pulsando fuera.',
      'Mientras trabaja, usa busy para que no se cierre.',
      'La confirmación dice qué se pierde.',
      'Tamaños: sm para una pregunta, md para pocos campos, lg para un formulario largo y xl si lleva vista previa.',
      'Con cambios sin guardar, cerrar pregunta antes.',
    ],
    avoid: [
      'Llevar un formulario a otra pantalla.',
      'Un modal encima de otro, salvo una pregunta breve o una ayuda del propio formulario.',
      'Confirmar algo que se puede deshacer.',
    ],
    code: `<Modal\n  open={abierto}\n  onClose={cerrar}\n  title="Programar publicación"\n  footer={<>\n    <Button onClick={cerrar}>\n      Cancelar\n    </Button>\n    <Button variant="primary">\n      Programar\n    </Button>\n  </>}\n>\n  …\n</Modal>`,
  },
  {
    id: 'avisos',
    name: 'Avisos',
    intro: 'Dicen qué pasó, dónde y qué hacer ahora.',
    Demo: Notices,
    rules: [
      'Fijo si hay algo que resolver; breve si solo confirma.',
      'Un error dice la causa y el arreglo.',
      'El aviso repite el verbo del botón: «Programar», «Publicación programada».',
    ],
    avoid: ['«Algo salió mal».', 'Avisos breves con información que haga falta después.', 'Más de un aviso fijo por el mismo problema.'],
    code: `const toast = useToast()\n\ntoast({\n  title: 'Publicación programada',\n})\n\n<Notice\n  tone="danger"\n  title="No se pudo publicar"\n>\n  Vuelve a cargar la imagen 3.\n</Notice>`,
  },
  {
    id: 'progreso',
    name: 'Progreso',
    intro: 'El trazo avanza de nodo en nodo, como los circuitos del logo de Mindware.',
    Demo: Progress,
    rules: [
      'Úsalo cuando haya pasos reales y en orden.',
      'Si falla, se detiene en ese paso y explica por qué.',
      'Muestra la duración al completar cada paso.',
    ],
    avoid: ['Pasos inventados para entretener.', 'Porcentajes que no se pueden medir.'],
    code: `<Steps\n  label="Progreso"\n  steps={[\n    { title: 'Revisar la pieza',\n      state: 'done',\n      meta: '0.2 s' },\n    { title: 'Publicar',\n      state: 'active' },\n  ]}\n/>`,
  },
  {
    id: 'temas',
    name: 'Temas',
    intro: 'Para explicar algo largo por partes, con el índice siempre a la vista.',
    Demo: Reading,
    rules: [
      'Cada tema se entiende solo y cabe sin desplazarse en escritorio.',
      'Va en un modal lg, con «Atrás» y «Siguiente» en el pie.',
      'Se puede ir a cualquiera desde el índice.',
    ],
    avoid: ['Usarlo para un formulario: eso es Stepper.', 'Más de seis temas.'],
    code: `<Chapters\n  label="Temas"\n  chapters={temas}\n  current={tema}\n  onChange={setTema}\n/>`,
  },
  {
    id: 'pasos',
    name: 'Formulario por pasos',
    intro: 'Divide un formulario largo sin obligar a llenarlo en orden.',
    Demo: Guided,
    rules: [
      'Tres o cuatro pasos con nombre corto.',
      'Un paso con algo que corregir se marca después de visitarlo.',
      'La acción final solo sale en el último paso.',
    ],
    avoid: ['Pasos para un formulario que cabe entero.'],
    code: `<Stepper\n  label="Pasos de la publicación"\n  steps={[{ title: 'Piezas', state: 'done' }, { title: 'Texto' }]}\n  current={paso}\n  onChange={ir}\n/>`,
  },
  {
    id: 'vacio',
    name: 'Vacío y carga',
    intro: 'Una pantalla sin datos también tiene que orientar.',
    Demo: Empty,
    rules: [
      'Vacío: qué falta, por qué importa y un botón.',
      'Sin resultados: ofrece quitar los filtros.',
      'Carga: usa la forma del contenido que viene.',
    ],
    avoid: ['«No hay datos».', 'Un giro en medio de una pantalla vacía.'],
    code: `<EmptyState\n  icon={Images}\n  title="Todavía no hay publicaciones"\n  action={<Button>Crear</Button>}\n>\n  Crea la primera.\n</EmptyState>`,
  },
]
