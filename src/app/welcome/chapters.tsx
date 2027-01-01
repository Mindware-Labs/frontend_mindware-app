import {
  CalendarDays,
  Camera,
  ChevronRight,
  FilePlus2,
  FileText,
  FolderUp,
  House,
  Lightbulb,
  Megaphone,
  PencilLine,
  ScrollText,
  Send,
  ShieldCheck,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { KindBadge, StatusBadge, type PostStatus } from '../../ui'
import { formats, newPostUrl } from '../posts/post'
import css from './Welcome.module.css'

function Page({ title, lead, tip, children }: { title: string; lead: ReactNode; tip: ReactNode; children: ReactNode }) {
  return (
    <div className={css.page}>
      <header>
        <h3>{title}</h3>
        <p>{lead}</p>
      </header>
      {children}
      <p className={css.tip}>
        <Lightbulb size={16} aria-hidden />
        <span>{tip}</span>
      </p>
    </div>
  )
}

function Row({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: ReactNode }) {
  return (
    <li>
      <span className={css.icon}>
        <Icon size={18} aria-hidden />
      </span>
      <div>
        <strong>{title}</strong>
        <p>{children}</p>
      </div>
    </li>
  )
}

export const What = () => (
  <Page
    title="Todo lo que sale en Instagram, en un solo lugar"
    lead="Aquí el equipo prepara, revisa y programa las publicaciones de @labsmindware. La app las publica sola, a su hora."
    tip="Una historia con encuesta, pregunta o enlace la publica una persona desde Instagram: la app avisa a su hora."
  >
    <ul className={css.rows}>
      <Row icon={CalendarDays} title="Se planea">
        El calendario del mes dice qué toca cada día y qué falta por hacer.
      </Row>
      <Row icon={PencilLine} title="Se prepara y se revisa">
        Cada publicación lleva su foto o video, su texto y su fecha. Alguien del equipo la aprueba.
      </Row>
      <Row icon={Send} title="Se publica sola">
        A la hora elegida sale en Instagram. Si algo falla, la app avisa y dice qué hacer.
      </Row>
    </ul>
  </Page>
)

const journey: [PostStatus, string][] = [
  ['borrador', 'Se está preparando. Cuando esté lista, pulsa «Enviar a revisión».'],
  ['en_revision', 'Espera a que alguien la apruebe o la devuelva con un comentario.'],
  ['programada', 'Está aprobada y tiene fecha. No hay que hacer nada más.'],
  ['publicada', 'Ya está en Instagram, con su enlace para abrirla.'],
  ['fallida', 'No pudo salir. Ábrela para ver el motivo, corregirla o reintentar.'],
]

export const Journey = () => (
  <Page
    title="Nada sale sin que alguien lo apruebe"
    lead="Todos tienen los mismos permisos: cualquiera puede aprobar, incluso lo que creó."
    tip="Si cambias el contenido de algo ya aprobado, vuelve a borrador. Cambiar solo la fecha no le quita la aprobación."
  >
    <ol className={css.journey}>
      {journey.map(([status, text]) => (
        <li key={status}>
          <StatusBadge status={status} />
          <p>{text}</p>
        </li>
      ))}
    </ol>
  </Page>
)

/** Las mismas del menú, con sus mismos iconos. */
const screens: [LucideIcon, string, string][] = [
  [House, 'Inicio', 'Lo que necesita atención hoy'],
  [CalendarDays, 'Calendario', 'Qué sale cada día y qué falta'],
  [ShieldCheck, 'Aprobaciones', 'Lo que espera revisión'],
  [FileText, 'Publicaciones', 'Todas, con su estado'],
  [Megaphone, 'Campañas', 'Publicaciones con un mismo objetivo'],
  [FolderUp, 'Carga masiva', 'Subir muchas piezas a la vez'],
  [Camera, 'Instagram', 'La conexión y el botón de detener todo'],
  [Users, 'Equipo', 'Quién tiene acceso e invitaciones'],
  [ScrollText, 'Auditoría', 'Quién hizo qué y cuándo'],
]

export const Screens = () => (
  <Page
    title="Dónde está cada cosa"
    lead="El menú de la izquierda lleva a todo. En el teléfono se abre con el botón de arriba."
    tip="Un número junto a Aprobaciones es lo que espera revisión. Un triángulo junto a Instagram es un problema por resolver."
  >
    <ul className={css.screens}>
      {screens.map(([Icon, title, text]) => (
        <li key={title}>
          <Icon size={16} aria-hidden />
          <div>
            <strong>{title}</strong>
            <p>{text}</p>
          </div>
        </li>
      ))}
    </ul>
  </Page>
)

export const Creating = () => (
  <Page
    title="Tres formas de crear"
    lead={
      <span className={css.kinds}>
        Puedes publicar
        {formats.map(({ value, label, icon }) => (
          <KindBadge key={value} kind={value} icon={icon} label={label} />
        ))}
      </span>
    }
    tip="Todo empieza como borrador: puedes probar con calma, porque nada sale sin aprobarse."
  >
    <ul className={css.rows}>
      <Row icon={FilePlus2} title="Una publicación">
        Pulsa «Crear publicación»: eliges el tipo, subes las piezas, escribes el texto y le pones fecha. Se guarda sola.
      </Row>
      <Row icon={CalendarDays} title="Desde lo planeado">
        En el Calendario, abre lo que toca ese día y crea su publicación con los datos ya puestos.
      </Row>
      <Row icon={FolderUp} title="Muchas a la vez">
        En Carga masiva, elige un calendario y sube todas sus fotos y videos. Cada archivo va a su publicación por el código
        de su nombre.
      </Row>
    </ul>
  </Page>
)

const steps = [
  { to: '/perfil', icon: UserRound, title: 'Completa tu perfil', text: 'Sube tu foto y elige qué avisos te llegan al correo.' },
  { to: '/calendario', icon: CalendarDays, title: 'Mira qué sale este mes', text: 'Abre cualquier día para ver lo planeado y lo que falta.' },
  { to: newPostUrl(), icon: FilePlus2, title: 'Crea tu primer borrador', text: 'Solo lo verá el equipo hasta que se apruebe.' },
]

export const Start = ({ onLeave }: { onLeave: () => void }) => (
  <Page
    title="Tus primeros pasos"
    lead="Elige por dónde empezar. Si algo te espera, lo verás en Inicio y en la campana."
    tip={
      <>
        Para volver a ver esta guía, pulsa tu nombre al pie del menú y elige <strong>Guía de la app</strong>.
      </>
    }
  >
    <ul className={css.links}>
      {steps.map(({ to, icon: Icon, title, text }) => (
        <li key={to}>
          <Link to={to} onClick={onLeave}>
            <span className={css.icon}>
              <Icon size={18} aria-hidden />
            </span>
            <span>
              <strong>{title}</strong>
              <span>{text}</span>
            </span>
            <ChevronRight size={16} aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  </Page>
)
