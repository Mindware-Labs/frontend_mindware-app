import { BookOpen, FileSpreadsheet, FileText, Folder, Sparkles, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Badge, Button, KindBadge, Panel } from '../../ui'
import { formats, type Format } from '../posts/post'
import css from './Imports.module.css'
import type { Part } from './PrepareModal'

export const Kind = ({ value }: { value: Format }) => {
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

/** Lo esencial a la vista; el detalle y el prompt se abren en una ventana. */
const Guide = ({ icon, title, onHelp, children }: { icon: LucideIcon; title: string; onHelp: (part: Part) => void; children: ReactNode }) => (
  <Panel
    icon={icon}
    title={title}
    action={
      <div className={css.row}>
        <Button size="sm" icon={BookOpen} onClick={() => onHelp('explicacion')}>
          Explicación
        </Button>
        <Button size="sm" icon={Sparkles} onClick={() => onHelp('convertir')}>
          Convertir con IA
        </Button>
      </div>
    }
  >
    <ul className={css.guide}>{children}</ul>
  </Panel>
)

/** Cómo llega cada archivo a su publicación del calendario. */
export const NamesGuide = ({ onHelp }: { onHelp: (part: Part) => void }) => (
  <Guide icon={FileText} title="Cómo nombrar los archivos" onHelp={onHelp}>
    <Example badge={<Kind value="imagen" />} files="P1.png">
      P1 es su código en el calendario.
    </Example>
    <Example badge={<Kind value="carrusel" />} files="P2-1.png, P2-2.png">
      El número marca el orden.
    </Example>
    <Example badge={<Kind value="reel" />} files="P3.mp4, P3-portada.png">
      El video y, si quieres, su portada.
    </Example>
    <Example badge={<Kind value="historia" />} files="H1.png">
      Una imagen o un video, en vertical.
    </Example>
  </Guide>
)

/** Cómo se arma la carpeta de un mes. */
export const FolderGuide = ({ onHelp }: { onHelp: (part: Part) => void }) => (
  <Guide icon={Folder} title="Cómo va la carpeta" onHelp={onHelp}>
    <Example badge={<Badge icon={FileSpreadsheet}>Excel</Badge>} files="calendario.xlsx">
      Una fila por publicación, con su código y su texto.
    </Example>
    <Example badge={<Kind value="imagen" />} files="01-ideas/1.png">
      Una subcarpeta por publicación, con su código.
    </Example>
    <Example badge={<Kind value="carrusel" />} files="02-excel/1.png, 2.png">
      El número marca el orden.
    </Example>
    <Example badge={<Kind value="reel" />} files="03-cerebro/1.mp4, portada.png">
      El video y, si quieres, su portada.
    </Example>
    <Example badge={<Kind value="historia" />} files="04-encuesta/1.png">
      Una imagen o un video, en vertical.
    </Example>
  </Guide>
)
