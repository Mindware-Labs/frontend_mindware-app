import { FileText } from 'lucide-react'
import { useState } from 'react'
import { EmptyState, SearchField, StatusBadge, Table } from '../../ui'
import { api } from '../api'
import { useLoadBy } from '../hooks'
import { LoadError } from '../LoadError'
import { withQuery, type PostSummary } from './post'
import css from './Posts.module.css'
import { PostName, showWhen } from './PostName'

/** Elegir entre publicaciones que ya existen: una al pulsarla, o varias marcándolas. */
export function PostPicker({
  undated = false,
  exclude,
  emptyText,
  onPick,
  selected,
  onSelect,
}: {
  /** Solo las que no tienen fecha. */
  undated?: boolean
  exclude?: (post: PostSummary) => boolean
  emptyText: string
  onPick?: (post: PostSummary) => void
  selected?: ReadonlySet<string>
  onSelect?: (ids: Set<string>) => void
}) {
  const [search, setSearch] = useState('')
  const path = withQuery('/posts', { search, undated, status: 'borrador,en_revision,aprobada,programada', recent: true, limit: '50' })
  const { data, error, reload } = useLoadBy(path, () => api<PostSummary[]>('GET', path))
  return (
    <div className={css.form}>
      <LoadError error={error} retry={reload} />
      {!error && (
        <Table
          caption="Publicaciones para elegir"
          noun={['publicación', 'publicaciones']}
          pageKey={search}
          toolbar={<SearchField label="Buscar publicación" value={search} onChange={setSearch} />}
          rows={data?.filter((post) => !exclude?.(post)) ?? []}
          loading={!data}
          getId={({ id }) => id}
          rowLabel={({ name }) => name}
          onOpen={onPick}
          selected={selected}
          onSelect={onSelect}
          columns={[
            { id: 'name', header: 'Publicación', cell: (post) => <PostName post={post} /> },
            { id: 'status', header: 'Estado', cell: ({ status }) => <StatusBadge status={status} /> },
            ...(undated
              ? []
              : [
                  { id: 'when', header: 'Fecha', cell: showWhen },
                  { id: 'campaign', header: 'Campaña', cell: ({ campaign }: PostSummary) => campaign ?? 'Ninguna' },
                ]),
          ]}
          empty={
            <EmptyState icon={FileText} title="No hay ninguna para elegir">
              {search ? 'Prueba con otro texto.' : emptyText}
            </EmptyState>
          }
        />
      )}
    </div>
  )
}
