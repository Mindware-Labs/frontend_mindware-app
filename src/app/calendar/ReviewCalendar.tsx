import { CalendarDays, CircleAlert, Equal, PencilLine, Plus, Split } from 'lucide-react'
import { useState } from 'react'
import { Badge, Button, Checkbox, EmptyState, Notice, Panel, Segmented, Table, Tags } from '../../ui'
import { showClock, showDay } from '../dates'
import { useDialog } from '../hooks'
import css from './Calendar.module.css'
import { clashes, type Compared, type Comparison } from './planned'
import { BriefModal, ChangeList, FormatBadge } from './PlannedModal'

const states = {
  nueva: { label: 'Nueva', many: 'Nuevas', tone: 'accent', icon: Plus },
  cambia: { label: 'Cambia', many: 'Cambian', tone: 'warn', icon: PencilLine },
  igual: { label: 'Igual', many: 'Sin cambios', tone: 'neutral', icon: Equal },
  error: { label: 'Con error', many: 'Con error', tone: 'danger', icon: CircleAlert },
} as const

export const amount = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

/** Lo que pasaría al guardar: qué es nuevo, qué cambia, qué choca y qué tiene errores. */
export function Review({
  found,
  editing,
  remove,
  onRemove,
  replace,
  onReplace,
}: {
  found: Comparison
  /** El Excel trae solo cambios para un calendario cargado. */
  editing: boolean
  remove: boolean
  onRemove: (remove: boolean) => void
  /** Filas que chocan donde vale lo del Excel, por su lugar en la lista. */
  replace: ReadonlySet<number>
  onReplace: (replace: ReadonlySet<number>) => void
}) {
  const [state, setState] = useState<Compared['state'] | 'todas'>('todas')
  const reading = useDialog<Compared>()
  const count = (which: string) => found.rows.filter((row) => row.state === which).length
  const failed = count('error')
  const together = found.rows.filter(({ meets }) => meets.length > 0)
  const { missing } = found
  return (
    <div className={css.form}>
      {editing && !count('cambia') && !count('nueva') && (
        <Notice title="Este Excel no cambia nada">
          {failed ? 'Corrige las filas con error y súbelo otra vez.' : 'Todo lo que trae ya está igual en el calendario.'}
        </Notice>
      )}
      {failed > 0 && (
        <Notice tone="warn" title={failed === 1 ? '1 fila tiene un error y no se cargará' : `${failed} filas tienen un error y no se cargarán`}>
          Puedes cargar las demás, corregir el Excel y subirlo otra vez.
        </Notice>
      )}
      {found.warnings.length > 0 && (
        <Notice tone="warn" title="Revisa esto en el Excel">
          {found.warnings.join(' ')}
        </Notice>
      )}
      {together.length > 0 && (
        <Notice tone="warn" title={together.length === 1 ? '1 sale a la misma hora que otra' : `${together.length} salen a la misma hora que otra`}>
          {together.map(({ code, meets }) => `${code} con ${meets.join(' y ')}`).join('. ')}. Puedes guardarlas así o cambiarles la hora.
        </Notice>
      )}
      {missing.length > 0 && (
        <Notice title={`${amount(missing.length, 'publicación planeada ya no viene', 'publicaciones planeadas ya no vienen')} en el Excel`}>
          {missing.map(({ code }) => code).join(', ')}. Si no marcas la casilla, se quedan como están.
        </Notice>
      )}
      {missing.length > 0 && <Checkbox label="Quitar también las que ya no vienen" checked={remove} onChange={onRemove} />}
      <Clashes rows={found.rows} replace={replace} onReplace={onReplace} />
      <Table
        caption={`Filas de ${found.name}`}
        noun={['fila', 'filas']}
        pageKey={state}
        rows={state === 'todas' ? found.rows : found.rows.filter((row) => row.state === state)}
        getId={(row) => String(found.rows.indexOf(row))}
        rowLabel={({ code, title }) => `${code} ${title}`}
        onOpen={reading.show}
        toolbar={
          <Tags
            label="Filas"
            value={state}
            onChange={setState}
            options={[
              { value: 'todas', label: 'Todas', count: found.rows.length },
              ...(Object.keys(states) as Compared['state'][])
                .filter((which) => count(which) > 0)
                .map((which) => ({ value: which, label: states[which].many, count: count(which) })),
            ]}
          />
        }
        columns={[
          { id: 'title', header: 'Publicación', cell: ({ code, title }) => [code, title].filter(Boolean).join(' ') || 'Sin código' },
          {
            id: 'when',
            header: 'Fecha',
            sort: ({ day, at }) => `${day ?? ''}${at ?? ''}`,
            cell: ({ day, at }) => (day ? `${showDay(day)}${at ? `, ${showClock(at)}` : ''}` : 'Sin fecha'),
          },
          { id: 'format', header: 'Formato', cell: ({ format }) => (format ? <FormatBadge format={format} /> : 'Sin formato') },
          { id: 'concept', header: 'Concepto', cell: ({ concept }) => <span className={css.clip}>{concept || 'Sin concepto'}</span> },
          {
            id: 'state',
            header: 'Al guardar',
            cell: (row) => (
              <span className={css.result}>
                <Badge tone={states[row.state].tone} icon={states[row.state].icon}>
                  {states[row.state].label}
                </Badge>
                {row.problems.map((text) => (
                  <small key={text}>{text}</small>
                ))}
                {row.state === 'cambia' && <small>{row.changes.map(({ label }) => label).join(', ') || 'Solo su publicación'}</small>}
                {row.state === 'cambia' && row.hasPost && <small>{aboutPost(row, editing, replace.has(found.rows.indexOf(row)))}</small>}
              </span>
            ),
          },
        ]}
        empty={<EmptyState icon={CalendarDays} title="No hay filas así">Elige otro grupo arriba.</EmptyState>}
      />
      {reading.value && <BriefModal key={reading.key} item={reading.value} open={reading.open} onClose={reading.close} />}
    </div>
  )
}

function aboutPost(row: Compared, editing: boolean, replaced: boolean) {
  if (!editing) return 'Su publicación ya existe y no se toca.'
  if (row.note && !row.steps.length) return row.note
  if (!row.steps.length) return 'Su publicación no cambia.'
  if (clashes(row).length) return replaced ? 'Su publicación toma lo del Excel.' : 'Choca con su publicación: lo que choca se queda como está.'
  return 'También cambia su publicación.'
}

/** Publicaciones que dicen otra cosa o ya están aprobadas: una por una, se decide qué vale. */
function Clashes({
  rows,
  replace,
  onReplace,
}: {
  rows: Compared[]
  replace: ReadonlySet<number>
  onReplace: (replace: ReadonlySet<number>) => void
}) {
  const found = rows.map((row, index) => ({ row, index })).filter(({ row }) => clashes(row).length > 0)
  if (!found.length) return null
  const choose = (index: number, take: boolean) => {
    const next = new Set(replace)
    if (take) next.add(index)
    else next.delete(index)
    onReplace(next)
  }
  return (
    <Panel
      icon={Split}
      title={found.length === 1 ? '1 publicación choca con el Excel' : `${found.length} publicaciones chocan con el Excel`}
      action={
        found.length > 1 && (
          <span className={css.row}>
            <Button size="sm" onClick={() => onReplace(new Set())}>
              Dejar todas
            </Button>
            <Button size="sm" onClick={() => onReplace(new Set(found.map(({ index }) => index)))}>
              Usar el Excel en todas
            </Button>
          </span>
        )
      }
    >
      <p className={css.muted}>Tachado, lo que tiene ahora la publicación; subrayado, lo que trae el Excel. Si no eliges, se queda como está.</p>
      <ul className={css.clashes}>
        {found.map(({ row, index }) => (
          <li key={index}>
            <div className={css.step}>
              <div>
                <strong>
                  {row.code} {row.title}
                </strong>
                <p className={css.muted}>{[...new Set(clashes(row).map(({ clash }) => clash))].join('. ')}.</p>
              </div>
              <Segmented<'dejar' | 'excel'>
                label={`Qué vale en ${row.code}`}
                value={replace.has(index) ? 'excel' : 'dejar'}
                onChange={(what) => choose(index, what === 'excel')}
                options={[
                  { value: 'dejar', label: 'Dejar la publicación' },
                  { value: 'excel', label: 'Usar el Excel' },
                ]}
              />
            </div>
            <ChangeList changes={clashes(row)} />
          </li>
        ))}
      </ul>
    </Panel>
  )
}
