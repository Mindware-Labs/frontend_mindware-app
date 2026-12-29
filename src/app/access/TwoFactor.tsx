import { Copy, Download } from 'lucide-react'
import { useState } from 'react'
import { Button, CodeField, IconButton, Notice, useToast } from '../../ui'
import { useSubmit } from '../hooks'
import css from './Access.module.css'

export type Enrollment = { key: string; image: string }

function useCopy() {
  const toast = useToast()
  return async (text: string, done: string) => {
    try {
      await navigator.clipboard.writeText(text)
      toast({ title: done })
    } catch {
      toast({ tone: 'danger', title: 'No se pudo copiar', detail: 'Selecciona el texto y cópialo a mano.' })
    }
  }
}

/** Escanear el código QR y demostrar que el teléfono ya da códigos. */
export function EnrollForm({
  enrollment: { key, image },
  onConfirm,
}: {
  enrollment: Enrollment
  onConfirm: (code: string) => Promise<void>
}) {
  const [code, setCode] = useState('')
  const form = useSubmit(() => onConfirm(code))
  const copy = useCopy()
  return (
    <form className={css.form} noValidate onSubmit={form.submit}>
      <p>Escanea este código con tu app de códigos:</p>
      <img className={css.qr} src={`data:image/svg+xml,${encodeURIComponent(image)}`} alt="Código QR de los dos pasos" />
      <div>
        <p>¿No puedes escanearlo? Escribe esta clave:</p>
        <div className={css.key}>
          <code>{key.match(/.{1,4}/g)?.join(' ')}</code>
          <IconButton icon={Copy} label="Copiar clave" size="sm" onClick={() => copy(key, 'Clave copiada')} />
        </div>
      </div>
      <CodeField
        label="Código que muestra la app"
        value={code}
        onChange={setCode}
        error={form.of('code')}
      />
      {form.general && <Notice tone="danger" title={form.general} />}
      <Button type="submit" variant="primary" loading={form.busy}>
        Activar los dos pasos
      </Button>
    </form>
  )
}

/** Se muestran una sola vez. */
export function RecoveryCodes({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  const copy = useCopy()
  const text = codes.join('\n')
  const download = () => {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([`Códigos de recuperación de Mindware App\n\n${text}\n`]))
    link.download = 'codigos-mindware-app.txt'
    link.click()
    URL.revokeObjectURL(link.href)
  }
  return (
    <div className={css.form}>
      <Notice tone="warn" title="Guárdalos ahora: no se vuelven a mostrar">
        Si pierdes el teléfono, cada uno te deja entrar una vez.
      </Notice>
      <ul className={css.codes}>
        {codes.map((code) => (
          <li key={code}>
            <code>{code}</code>
          </li>
        ))}
      </ul>
      <div className={css.actions}>
        <Button icon={Copy} onClick={() => copy(text, 'Códigos copiados')}>
          Copiar
        </Button>
        <Button icon={Download} onClick={download}>
          Descargar
        </Button>
      </div>
      <Button variant="primary" onClick={onDone}>
        Ya los guardé
      </Button>
    </div>
  )
}
