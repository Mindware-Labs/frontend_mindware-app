import { Check, Copy, ListTree, Megaphone, Pencil, SearchX, Trash2 } from 'lucide-react'
import { useState } from 'react'
import {
  Badge,
  Button,
  Details,
  EmptyState,
  Panel,
  Progress,
  postStatus,
  IconButton,
  RowActions,
  Segmented,
  Stats,
  StatusBadge,
  Table,
  Tabs,
  Tags,
  Timeline,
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
        <Table
          caption="Publicaciones"
          noun={['publicación', 'publicaciones']}
          pageKey={view}
          toolbar={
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
          }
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
              <Button size="sm" variant="primary" icon={Check} onClick={approve}>
                Aprobar
              </Button>
            </>
          }
          rowActions={(post) => (
            <RowActions
              label={`Acciones de ${post.title}`}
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
              action={<Button onClick={() => setView('datos')}>Limpiar filtros</Button>}
            >
              Prueba con otra fecha o quita los filtros para verlas todas.
            </EmptyState>
          }
        />
        {active && view === 'datos' && (
          <Panel icon={ListTree} title={active.title} action={<StatusBadge status={active.status} />}>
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
  const [tag, setTag] = useState('todas')
  const [tab, setTab] = useState<Tab>('contenido')
  return (
    <>
      <Specimen title="Panel de detalle" note="Aparece a la derecha al elegir un elemento." plain>
        <Panel icon={ListTree} title="Tu Excel ya es un sistema" action={<Button size="sm" icon={Pencil}>Editar</Button>}>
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
      <Specimen title="Ficha con nombres resaltados" note="Con `strong`, para encontrar un dato de un vistazo." plain>
        <Panel icon={ListTree} title="Detalles">
          <Details
            strong
            items={[
              { label: 'Pilar', value: 'Problema' },
              { label: 'Llamada a la acción', value: 'Escríbenos por mensaje directo.' },
            ]}
          />
        </Panel>
      </Specimen>
      <Specimen title="Cifras" note="Un vistazo al mes. Cada una puede llevar a su listado." plain>
        <Stats
          items={[
            { label: 'Publicadas', value: 4, icon: Check, tone: 'ok' },
            { label: 'Pendientes', value: 2, icon: Pencil, tone: 'warn', detail: 'Por terminar' },
          ]}
        />
      </Specimen>
      <Specimen title="Cronología" note="Lo que le pasó a un elemento, por días. Cada registro lleva su icono, su color y su lugar.">
        <Timeline
          groups={[
            {
              title: 'Hoy',
              items: [
                { id: 1, step: 1, name: 'Ana Pérez', label: 'Creación', icon: Pencil, tone: 'ok', time: '9:10 a. m.', dateTime: '2027-01-01T13:10:00Z', children: <p>Creó la publicación</p> },
                { id: 2, step: 2, name: 'Luis Gil', label: 'Aprobación', icon: Check, tone: 'accent', time: '9:40 a. m.', dateTime: '2027-01-01T13:40:00Z', children: <p>Aprobó la publicación</p> },
              ],
            },
          ]}
        />
      </Specimen>
      <Specimen title="Datos clave" note="Con `compact`: lo primero que se busca en una ficha. `action` permite cambiarlo ahí mismo." plain>
        <Stats
          compact
          items={[
            { label: 'Estado', value: 'Programada', icon: Check, tone: 'accent', detail: 'Saldrá sola' },
            {
              label: 'Sale',
              value: 'mié, 6 ene, 12:30 p. m.',
              icon: Pencil,
              action: <IconButton icon={Pencil} size="sm" label="Cambiar la fecha" />,
            },
          ]}
        />
      </Specimen>
      <Specimen title="Columnas" note="Cambia el ancho de la ventana: se ponen una debajo de otra si no caben." plain>
        <Columns>
          <Panel icon={Megaphone} title="Lo principal">Nombre y fechas</Panel>
          <Panel icon={ListTree} title="Más detalles">Notas y enlace</Panel>
        </Columns>
      </Specimen>
      <Specimen title="Resumen con cantidades" note="Va en la cabecera. Al pulsar un estado, filtra el listado.">
        <Tags
          label="Estado de las campañas"
          value={tag}
          onChange={setTag}
          options={[
            { value: 'todas', label: 'Todas', count: 6 },
            { value: 'activas', label: 'Activas', count: 4 },
            { value: 'cerradas', label: 'Cerradas', count: 2 },
          ]}
        />
      </Specimen>
      <Specimen title="Pestañas" note="Muévete también con las flechas del teclado.">
        <Tabs<Tab>
          full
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
      'Los filtros van en `toolbar`, sobre la tarjeta. Al seleccionar filas, ahí salen sus acciones.',
      'Con `noun` se reparte en páginas de 10, 25 o 50.',
      'Si la lista puede crecer sin límite, `remote` deja las páginas al servidor.',
      'Las acciones de cada fila van a la vista, con RowActions.',
      'En un teléfono cada fila se vuelve una tarjeta, sin hacer nada más.',
      'Toda tabla define su carga y su estado vacío.',
    ],
    avoid: ['Más de siete columnas.', 'Más de cuatro acciones por fila.', 'Líneas verticales.'],
    code: `<Table\n  caption="Publicaciones"\n  columns={columnas}\n  rows={publicaciones}\n  getId={(p) => p.id}\n  rowLabel={(p) => p.titulo}\n  onOpen={abrir}\n  noun={['publicación', 'publicaciones']}\n  pageKey={filtros}\n  toolbar={<Filters … />}\n  empty={<EmptyState … />}\n/>`,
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
    code: `<Panel icon={ListTree} title={pieza.titulo}>\n  <Details\n    items={[\n      { label: 'Formato',\n        value: 'Carrusel' },\n    ]}\n  />\n</Panel>`,
  },
]

