import {
  Blocks,
  CalendarDays,
  Camera,
  Download,
  FileText,
  Megaphone,
  ScrollText,
  SearchX,
  Server,
  Settings,
  Users,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { useState } from 'react'
import {
  Avatar,
  Badge,
  Button,
  ButtonLink,
  DateField,
  EmptyState,
  Filters,
  SearchField,
  Segmented,
  Table,
  type Column,
} from '../../ui'
import { api } from '../api'
import { changedNames } from '../Changes'
import { showMoment } from '../dates'
import { EntryModal, type Entry } from '../Diary'
import { useLoadBy } from '../hooks'
import { LoadError } from '../LoadError'
import { serverUrl } from '../server'
import { PageHeader } from '../PageHeader'
import { withQuery } from '../posts/post'
import { CampaignFilter, FilterSelect, PersonFilter } from '../posts/PostFilters'
import { useFilters } from '../useFilters'
import css from './Audit.module.css'

type Page = { records: Entry[]; total: number; page: number; actions: { value: string; label: string }[] }

/** Con qué se filtra y qué tipos de registro lleva cada uno, como en `sentences.rs`. */
const modules: { value: string; label: string; icon: LucideIcon; kinds: string[] }[] = [
  { value: 'publicaciones', label: 'Publicaciones', icon: FileText, kinds: ['post', 'batch', 'import'] },
  { value: 'calendario', label: 'Calendario', icon: CalendarDays, kinds: ['calendar'] },
  { value: 'campanas', label: 'Campañas', icon: Megaphone, kinds: ['campaign'] },
  { value: 'instagram', label: 'Instagram', icon: Camera, kinds: ['instagram'] },
  { value: 'equipo', label: 'Equipo', icon: Users, kinds: ['person', 'invitation'] },
  { value: 'sistema', label: 'Sistema', icon: Settings, kinds: ['email', 'audit'] },
]

const SIZE = 25
const none = { texto: '', persona: '', modulo: '', accion: '', campana: '', desde: '', hasta: '' }

const columns: Column<Entry>[] = [
  {
    id: 'what',
    header: 'Qué pasó',
    cell: ({ actor, sentence }) => (
      <span className={css.what}>
        <Avatar name={actor} />
        <span>
          <strong>{actor}</strong> {sentence}
        </span>
      </span>
    ),
  },
  {
    id: 'module',
    header: 'Módulo',
    cell: ({ entityKind }) => {
      const module = modules.find(({ kinds }) => kinds.includes(entityKind))
      return module && <Badge icon={module.icon}>{module.label}</Badge>
    },
  },
  {
    id: 'changes',
    header: 'Datos guardados',
    cell: (entry) => (entry.children ? `${entry.children} ${entry.children === 1 ? 'elemento' : 'elementos'}` : changedNames(entry) || 'Sin más datos'),
  },
  {
    id: 'when',
    header: 'Cuándo',
    cell: ({ at }) => (
      <time className={css.when} dateTime={at}>
        {showMoment(at)}
      </time>
    ),
  },
]

export function Audit() {
  const { values, update } = useFilters([
    'quien', 'texto', 'persona', 'modulo', 'accion', 'campana', 'desde', 'hasta', 'pagina', 'filas',
  ] as const)
  const [open, setOpen] = useState<Entry>()
  const system = values.quien === 'sistema'
  const size = Number(values.filas) || SIZE
  const query = {
    search: values.texto,
    person: system ? '' : values.persona,
    module: values.modulo,
    action: values.accion,
    campaign: values.campana,
    from: values.desde,
    to: values.hasta,
    system,
  }
  const path = withQuery('/audit', { ...query, page: values.pagina, size: String(size) })
  const { data, error, reload } = useLoadBy(path, () => api<Page>('GET', path))

  // Con otros filtros hay otras páginas: se vuelve a la primera.
  const filter = (part: Parameters<typeof update>[0]) => update({ pagina: '', ...part })
  const count = [query.person, values.modulo, values.accion, values.campana, values.desde, values.hasta].filter(Boolean).length
  const active = count > 0 || !!values.texto
  const clear = active ? () => filter(none) : undefined

  return (
    <>
      <PageHeader
        title="Auditoría"
        tabs={
          <Segmented
            label="Quién lo hizo"
            value={system ? 'sistema' : 'equipo'}
            onChange={(quien) => filter({ quien: quien === 'equipo' ? '' : quien, accion: '' })}
            options={[
              { value: 'equipo', label: 'Equipo', icon: Users },
              { value: 'sistema', label: 'Sistema', icon: Server },
            ]}
          />
        }
        action={
          <ButtonLink to={serverUrl(withQuery('/audit/export', query))} external icon={Download}>
            {active ? 'Exportar lo filtrado' : 'Exportar a Excel'}
          </ButtonLink>
        }
      />
      <LoadError error={error} retry={reload} />
      {(data || !error) && (
        <Table
          caption="Registros de la auditoría, primero los más recientes"
          noun={['registro', 'registros']}
          remote={{
            page: data?.page ?? 1,
            size,
            total: data?.total ?? 0,
            onPage: (page) => update({ pagina: page === 1 ? '' : String(page) }),
            onSize: (next) => filter({ filas: next === SIZE ? '' : String(next) }),
          }}
          toolbar={
            <Filters
              count={count}
              onClear={clear}
              search={<SearchField label="Buscar por nombre" value={values.texto} onChange={(texto) => filter({ texto })} />}
            >
              {!system && <PersonFilter label="Persona" value={values.persona} onChange={(persona) => filter({ persona })} />}
              <FilterSelect label="Módulo" all="Todos" icon={Blocks} options={modules} value={values.modulo} onChange={(modulo) => filter({ modulo })} />
              <FilterSelect label="Acción" all="Todas" icon={Zap} options={data?.actions ?? []} value={values.accion} onChange={(accion) => filter({ accion })} />
              <CampaignFilter value={values.campana} onChange={(campana) => filter({ campana })} />
              <DateField compact label="Desde" value={values.desde} max={values.hasta || undefined} onChange={(desde) => filter({ desde })} />
              <DateField compact label="Hasta" value={values.hasta} min={values.desde || undefined} onChange={(hasta) => filter({ hasta })} />
            </Filters>
          }
          columns={columns}
          rows={data?.records ?? []}
          loading={!data}
          getId={({ id }) => String(id)}
          rowLabel={({ actor, sentence }) => `${actor} ${sentence}`}
          onOpen={setOpen}
          empty={
            <EmptyState
              icon={active ? SearchX : ScrollText}
              title={active ? 'Nada coincide' : 'Todavía no hay registros'}
              action={clear && <Button onClick={clear}>Limpiar filtros</Button>}
            >
              {active
                ? 'Prueba con otras fechas o quita algún filtro.'
                : system
                  ? 'Aquí verás lo que la app hace sola, como publicar o reintentar.'
                  : 'Aquí quedará todo lo que haga el equipo.'}
            </EmptyState>
          }
        />
      )}
      <EntryModal entry={open} onClose={() => setOpen(undefined)} />
    </>
  )
}
