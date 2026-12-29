import type { LucideIcon } from 'lucide-react'
import { useRef } from 'react'
import { Button } from './Button'

/** Abre el selector de archivos del sistema. */
export function FileButton({
  children,
  icon,
  accept,
  loading,
  onPick,
}: {
  children: string
  icon: LucideIcon
  /** Tipos admitidos, como «image/png,image/jpeg». */
  accept: string
  loading?: boolean
  onPick: (file: File) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <Button icon={icon} loading={loading} onClick={() => input.current?.click()}>
        {children}
      </Button>
      <input
        ref={input}
        type="file"
        hidden
        accept={accept}
        onChange={(event) => {
          const file = event.target.files?.[0]
          // Permite elegir otra vez el mismo archivo.
          event.target.value = ''
          if (file) onPick(file)
        }}
      />
    </>
  )
}
