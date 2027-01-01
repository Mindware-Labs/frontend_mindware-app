import {
  Bell,
  CalendarPlus,
  Camera,
  CircleAlert,
  Clock,
  Hand,
  Hourglass,
  Mail,
  Megaphone,
  MessageSquare,
  OctagonX,
  Play,
  ShieldAlert,
  Undo2,
  type LucideIcon,
} from 'lucide-react'

type Kind = { icon: LucideIcon; tone: 'accent' | 'ok' | 'warn' | 'danger' | 'neutral'; module: string }

const kinds: Record<string, Kind> = {
  fallida: { icon: CircleAlert, tone: 'danger', module: 'Publicación' },
  atrasada: { icon: Clock, tone: 'danger', module: 'Publicación' },
  vencida: { icon: Clock, tone: 'danger', module: 'Publicación' },
  a_mano: { icon: Hand, tone: 'warn', module: 'Historia' },
  sin_aprobar: { icon: Clock, tone: 'warn', module: 'Aprobaciones' },
  revision: { icon: Hourglass, tone: 'accent', module: 'Aprobaciones' },
  devuelta: { icon: Undo2, tone: 'warn', module: 'Publicación' },
  comentario: { icon: MessageSquare, tone: 'accent', module: 'Comentario' },
  dias: { icon: CalendarPlus, tone: 'warn', module: 'Calendario' },
  campana: { icon: Megaphone, tone: 'accent', module: 'Campaña' },
  instagram: { icon: Camera, tone: 'danger', module: 'Instagram' },
  detenido: { icon: OctagonX, tone: 'danger', module: 'Instagram' },
  reanudado: { icon: Play, tone: 'ok', module: 'Instagram' },
  correo: { icon: Mail, tone: 'warn', module: 'Correo' },
  seguridad: { icon: ShieldAlert, tone: 'warn', module: 'Seguridad' },
}

/** Icono, color y módulo de cada tipo de aviso. */
export const kindOf = (kind: string): Kind => kinds[kind] ?? { icon: Bell, tone: 'neutral', module: 'Aviso' }
