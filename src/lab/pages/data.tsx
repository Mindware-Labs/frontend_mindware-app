import { Check, Copy, Ellipsis, Pencil, SearchX, Trash2 } from 'lucide-react'
import { useState } from 'react'
import {
  Badge,
  Button,
  Details,
  EmptyState,
  Menu,
  Panel,
  Progress,
  postStatus,
  Segmented,
  StatusBadge,
  Table,
  Tabs,
  useToast,
  type Column,
  Columns,
  type PostStatus,
} from '../../ui'
import type { LabPage } from '../page'
import { samplePosts, showDate, type SamplePost } from '../samples'
import { Row, Specimen, Stack } from '../Specimen'

const columns: Column<SamplePost>[] = [
  { id: 'title', header: 'Publicación', cell: (post) => post.title, sort: (post) => post.title },
  { id: 'format', header: 'Formato', cell: (post) => post.format, sort: (post) => post.format },
  { id: 'status', header: 'Estado', cell: (post) => <StatusBadge status={post.status} /> },
  { id: 'date', header: 'Fecha', cell: (post) => showDate(post.date), sort: (post) => post.date, numeric: true },
]

type View = 'datos' | 'carga' | 'vacia'

function Tables() {
  const toast = useToast()
  const [view, setView] = useState<View>('datos')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [active, setActive] = useState<SamplePost>()

  const approve = () => {
    toast({ title: selected.size === 1 ? '1 publicación aprobada' : `${selected.size} publicaciones aprobadas` })
    setSelected(new Set())
  }

  return (
    <Specimen
      title="Tabla de publicaciones"
      note="Selecciona filas, ordena por una columna o pulsa una fila. El contenido es de ejemplo."
      plain
    >
      <Stack>
        <Segmented<View>
          label="Estado de la tabla"
          value={view}
          onChange={setView}
          options={[
            { value: 'datos', label: 'Con datos' },
            { value: 'carga', label: 'Cargando' },
            { value: 'vacia', label: 'Vacía' },
          ]}
        />
        <Table
          caption="Publicaciones"
          columns={columns}
          rows={view === 'datos' ? samplePosts : []}
          loading={view === 'carga'}
          getId={(post) => post.id}
          rowLabel={(post) => post.title}
          activeId={active?.id}
          onOpen={setActive}
          selected={selected}
          onSelect={setSelected}
          bulkActions={
            <>
              <Button size="sm" onClick={() => setSelected(new Set())}>
                Quitar selección
              </Button>
              <Button size="sm" variant="primary" icon={Check} onClick={approve}>
                Aprobar
              </Button>
            </>
          }
          rowActions={(post) => (
            <Menu
              size="sm"
              label={`Acciones de ${post.title}`}
              icon={Ellipsis}
              items={[
                { label: 'Editar', icon: Pencil, onSelect: () => toast({ title: 'Elegiste Editar' }) },
                { label: 'Duplicar', icon: Copy, onSelect: () => toast({ title: 'Elegiste Duplicar' }) },
                { label: 'Eliminar', icon: Trash2, danger: true, onSelect: () => toast({ title: 'Elegiste Eliminar' }) },
              ]}
            />
          )}
          empty={
            <EmptyState
              icon={SearchX}
              title="Ninguna publicación coincide"
              action={<Button onClick={() => setView('datos')}>Quitar filtros</Button>}
            >
              Prueba con otra fecha o quita los filtros para verlas todas.
            </EmptyState>
          }
        />
        {active && view === 'datos' && (
          <Panel title={active.title} action={<StatusBadge status={active.status} />}>
            <Details
              items={[
                { label: 'Formato', value: active.format },
                { label: 'Fecha', value: showDate(active.date) },
                { label: 'Cuenta', value: '@labsmindware' },
              ]}
            />
          </Panel>
        )}
      </Stack>
    </Specimen>
  )
}

const Statuses = () => (
  <>
    <Specimen title="Estados de una publicación" note="El recorrido completo, del borrador a Instagram.">
      <Row>
        {(Object.keys(postStatus) as PostStatus[]).map((status) => (
          <StatusBadge key={status} status={status} />
        ))}
      </Row>
    </Specimen>
    <Specimen title="Etiquetas generales" note="Para otros módulos, como las postulaciones.">
      <Row>
        <Badge>Sin revisar</Badge>
        <Badge tone="accent">En conversación</Badge>
        <Badge tone="ok">Ganada</Badge>
        <Badge tone="warn">Vence hoy</Badge>
        <Badge tone="danger">Perdida</Badge>
      </Row>
    </Specimen>
  </>
)

type Tab = 'contenido' | 'historial' | 'ajustes'

function Panels() {
  const [tab, setTab] = useState<Tab>('contenido')
  return (
    <>
      <Specimen title="Panel de detalle" note="Aparece a la derecha al elegir un elemento." plain>
        <Panel title="Tu Excel ya es un sistema" action={<Button size="sm" icon={Pencil}>Editar</Button>}>
          <Details
            items={[
              { label: 'Estado', value: <StatusBadge status="programada" /> },
              { label: 'Se publica', value: showDate('2027-01-06T12:30') },
              { label: 'Formato', value: 'Carrusel, 5 imágenes' },
              { label: 'Archivo', value: <code>carrusel-excel-01.jpg</code> },
            ]}
          />
        </Panel>
      </Specimen>
      <Specimen title="Columnas" note="Cambia el ancho de la ventana: se ponen una debajo de otra si no caben." plain>
        <Columns>
          <Panel title="Lo principal">Nombre y fechas</Panel>
          <Panel title="Más detalles">Notas y enlace</Panel>
        </Columns>
      </Specimen>
      <Specimen title="Pestañas" note="Muévete también con las flechas del teclado.">
        <Tabs<Tab>
          label="Secciones de la publicación"
          value={tab}
          onChange={setTab}
          tabs={[
            { value: 'contenido', label: 'Contenido' },
            { value: 'historial', label: 'Historial', count: 3 },
            { value: 'ajustes', label: 'Ajustes' },
          ]}
        >
          {
            {
              contenido: 'El texto y las imágenes de la publicación.',
              historial: 'Quién la creó, quién la aprobó y cada intento de publicarla.',
              ajustes: 'La fecha, la cuenta y el texto alternativo.',
            }[tab]
          }
        </Tabs>
      </Specimen>
    </>
  )
}

const Advance = () => (
  <Specimen title="Avance del mes">
    <Progress
      label="Avance de ejemplo"
      total={12}
      parts={[
        { label: 'Publicadas', value: 4, tone: 'ok' },
        { label: 'Programadas', value: 3, tone: 'accent' },
        { label: 'En revisión', value: 2, tone: 'warn' },
      ]}
    />
  </Specimen>
)

export const data: LabPage[] = [
  {
    id: 'avance',
    name: 'Avance',
    intro: 'Cuánto va de un total, separado por partes.',
    Demo: Advance,
    rules: ['La leyenda dice la cantidad de cada parte.', 'El orden de las partes es siempre el mismo.'],
    avoid: ['Usarlo para una sola cifra: basta con escribirla.', 'Más de cinco partes.'],
    code: `<Progress\n  label="Avance de enero"\n  total={12}\n  parts={[\n    { label: 'Publicadas',\n      value: 4, tone: 'ok' },\n  ]}\n/>`,
  },
  {
    id: 'tablas',
    name: 'Tablas',
    intro: 'Para comparar, ordenar y actuar sobre varias cosas a la vez.',
    Demo: Tables,
    rules: [
      'La primera columna identifica la fila y abre su detalle.',
      'Texto a la izquierda; cantidades y fechas a la derecha.',
      'Las acciones por lote aparecen al seleccionar.',
      'Toda tabla define su carga y su estado vacío.',
    ],
    avoid: ['Más de siete columnas.', 'Varios botones en cada fila: usa un menú.', 'Líneas verticales.'],
    code: `<Table\n  caption="Publicaciones"\n  columns={columnas}\n  rows={publicaciones}\n  getId={(p) => p.id}\n  rowLabel={(p) => p.titulo}\n  onOpen={abrir}\n  empty={<EmptyState … />}\n/>`,
  },
  {
    id: 'estados',
    name: 'Estados',
    intro: 'Un vistazo basta para saber en qué punto está cada cosa.',
    Demo: Statuses,
    rules: [
      'En publicaciones, usa StatusBadge: nombre, color e icono ya están definidos.',
      'Una o dos palabras.',
      'El mismo estado se llama igual en toda la app.',
    ],
    avoid: ['Inventar un estado en una pantalla.', 'Etiquetas que parecen botones.'],
    code: `<StatusBadge status="programada" />\n\n<Badge tone="warn">Vence hoy</Badge>`,
  },
  {
    id: 'paneles',
    name: 'Paneles y pestañas',
    intro: 'Agrupan el detalle de un elemento sin sacarte de donde estabas.',
    Demo: Panels,
    rules: [
      'Un panel, un tema.',
      'Paneles cortos o con campos: en columnas, para que no crucen toda la pantalla.',
      'Pestañas para partes de un mismo elemento.',
      'Muestra primero lo que más se consulta.',
    ],
    avoid: ['Un panel dentro de otro.', 'Pestañas para pasos en orden: usa el progreso.'],
    code: `<Panel title={pieza.titulo}>\n  <Details\n    items={[\n      { label: 'Formato',\n        value: 'Carrusel' },\n    ]}\n  />\n</Panel>`,
  },
]

