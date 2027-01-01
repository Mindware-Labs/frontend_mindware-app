import { Download, FileSpreadsheet, FileText, Folder, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Badge, ButtonLink, KindBadge, Panel } from '../../ui'
import { formats, type Format } from '../posts/post'
import css from './Imports.module.css'

const Format = ({ value }: { value: Format }) => {
  const { icon, label } = formats.find((format) => format.value === value)!
  return <KindBadge kind={value} icon={icon} label={label} />
}

const Example = ({ badge, files, children }: { badge: ReactNode; files: string; children: string }) => (
  <li>
    {badge}
    <code>{files}</code>
    <span>{children}</span>
  </li>
)

const Guide = ({ icon, title, action, children }: { icon: LucideIcon; title: string; action?: ReactNode; children: ReactNode }) => (
  <Panel icon={icon} title={title} action={action}>
    <ul className={css.guide}>{children}</ul>
  </Panel>
)

/** Cómo llega cada archivo a su publicación del calendario. */
export const NamesGuide = () => (
  <Guide icon={FileText} title="Cómo nombrar los archivos">
    <Example badge={<Format value="imagen" />} files="P1.png">
      El código que tiene en el calendario.
    </Example>
    <Example badge={<Format value="carrusel" />} files="P2-1.png, P2-2.png">
      El número marca el orden.
    </Example>
    <Example badge={<Format value="reel" />} files="P3.mp4, P3-portada.png">
      El video y, si quieres, su portada.
    </Example>
    <Example badge={<Badge icon={Folder}>Carpeta</Badge>} files="P2-preguntas/1.png">
      También vale una carpeta con el código.
    </Example>
  </Guide>
)

/** Cómo se arma la carpeta de un mes. */
export const FolderGuide = () => (
  <Guide
    icon={Folder}
    title="Cómo va la carpeta"
    action={
      <ButtonLink to="/plantilla-calendario.xlsx" external size="sm" icon={Download}>
        Descargar plantilla
      </ButtonLink>
    }
  >
    <Example badge={<Badge icon={FileSpreadsheet}>Excel</Badge>} files="calendario.xlsx">
      Una fila por publicación, con su código y su texto.
    </Example>
    <Example badge={<Format value="imagen" />} files="01-ideas/1.png">
      Una subcarpeta por publicación, con su código.
    </Example>
    <Example badge={<Format value="carrusel" />} files="02-excel/1.png, 2.png">
      El número marca el orden.
    </Example>
    <Example badge={<Format value="reel" />} files="03-cerebro/1.mp4, portada.png">
      El video y, si quieres, su portada.
    </Example>
  </Guide>
)
