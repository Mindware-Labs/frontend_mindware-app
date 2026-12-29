import { Button, Notice } from '../ui'
import type { ApiError } from './api'

/** La pantalla no pudo cargar sus datos. */
export const LoadError = ({ error, retry }: { error: ApiError | null; retry: () => unknown }) =>
  error && (
    <Notice
      tone="danger"
      title={error.message}
      action={
        <Button size="sm" onClick={() => void retry()}>
          Reintentar
        </Button>
      }
    />
  )
