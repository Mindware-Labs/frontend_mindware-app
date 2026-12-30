import { Play } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { Button } from '../../ui'
import type { LabPage } from '../page'
import { Specimen } from '../Specimen'
import css from './foundations.module.css'

function Swatch({ token, use }: { token: string; use: string }) {
  const node = useRef<HTMLSpanElement>(null)
  const [value, setValue] = useState('')
  useLayoutEffect(() => {
    setValue(getComputedStyle(node.current!).getPropertyValue(`--${token}`))
  }, [token])
  return (
    <div className={css.color}>
      <span ref={node} style={{ background: `var(--${token})` }} />
      <strong>{use}</strong>
      <code>--{token}</code>
      <small>{value}</small>
    </div>
  )
}

const palettes = [
  {
    title: 'Amatista',
    note: 'El único color de marca en la interfaz. Señala qué se puede hacer y qué está elegido.',
    colors: [
      ['accent', 'Acción principal'],
      ['accent-strong', 'Al señalar'],
      ['accent-line', 'Borde y foco'],
      ['accent-soft', 'Selección'],
    ],
  },
  {
    title: 'Superficies',
    note: 'Grises fríos, casi blancos. La tarjeta flota sobre el fondo.',
    colors: [
      ['surface', 'Paneles y ventanas'],
      ['canvas', 'Fondo'],
      ['sunken', 'Zonas hundidas'],
      ['line', 'Separadores'],
      ['line-strong', 'Borde de botón'],
      ['line-control', 'Borde de campo'],
      ['line-hover', 'Borde al señalar'],
    ],
  },
  {
    title: 'Texto',
    note: 'Tres niveles bastan para ordenar cualquier pantalla.',
    colors: [
      ['ink', 'Principal'],
      ['ink-soft', 'Secundario'],
      ['ink-muted', 'De apoyo'],
    ],
  },
  {
    title: 'Estados',
    note: 'Aparecen poco y siempre con icono o texto: el color solo no comunica.',
    colors: [
      ['ok', 'Correcto'],
      ['ok-soft', 'Fondo correcto'],
      ['warn', 'Atención'],
      ['warn-soft', 'Fondo de atención'],
      ['danger', 'Error'],
      ['danger-soft', 'Fondo de error'],
    ],
  },
] as const

const Colors = () =>
  palettes.map(({ title, note, colors }) => (
    <Specimen key={title} title={title} note={note}>
      <div className={css.colors}>
        {colors.map(([token, use]) => (
          <Swatch key={token} token={token} use={use} />
        ))}
      </div>
    </Specimen>
  ))

const scale = [
  ['2xl', '22 px', 'Título de pantalla', 700],
  ['xl', '21 px', 'Título de la entrada', 700],
  ['lg', '16 px', 'Título de sección o ventana', 700],
  ['md', '13 px', 'Texto general y controles', 400],
  ['sm', '12,5 px', 'Ayudas y detalles', 400],
  ['xs', '11,5 px', 'Etiquetas de campo', 600],
] as const

const Type = () => (
  <>
    <Specimen title="Escala" note="Onest en títulos y etiquetas; Geist en el resto.">
      <div className={css.type}>
        {scale.map(([size, px, use, weight]) => (
          <div key={size}>
            <small>
              {px}, peso {weight}
            </small>
            <span style={{ fontSize: `var(--text-${size})`, fontWeight: weight, fontFamily: weight > 400 ? 'var(--font-heading)' : undefined }}>{use}</span>
          </div>
        ))}
        <div>
          <small>Geist Mono</small>
          <code>carrusel-excel-01.jpg</code>
        </div>
      </div>
    </Specimen>
    <Specimen title="Esquinas" note="Cuanto más grande y más arriba está la pieza, más redonda.">
      <div className={css.shapes}>
        {(
          [
            ['md', '8 px', 'Avisos y opciones'],
            ['lg', '10 px', 'Botones, campos y listas'],
            ['xl', '12 px', 'Modales'],
            ['card', '16 px', 'Paneles y tablas'],
            ['full', 'Completa', 'Fotos y contadores'],
          ] as const
        ).map(([radius, px, use]) => (
          <div key={radius}>
            <div className={css.shape} style={{ borderRadius: `var(--radius-${radius})` }}>
              {px}
            </div>
            <small>{use}</small>
          </div>
        ))}
      </div>
    </Specimen>
  </>
)

const speeds = [
  ['fast', 'Rápida, 160 ms', 'Señalar, pulsar y cerrar'],
  ['base', 'Normal, 280 ms', 'Abrir modales, menús y pestañas'],
  ['slow', 'Pausada, 400 ms', 'Completar un paso o mostrar un aviso'],
] as const

function Motion() {
  const [moved, setMoved] = useState(false)
  return (
    <Specimen title="Velocidades" note="Las tres arrancan rápido y frenan suave.">
      {speeds.map(([token, name, use]) => (
        <div key={token} style={{ '--time': `var(--${token})` } as CSSProperties}>
          <strong>{name}</strong>
          <p>{use}</p>
          <div className={css.track}>
            <span className={moved ? css.moved : undefined} />
          </div>
        </div>
      ))}
      <Button icon={Play} onClick={() => setMoved(!moved)}>
        Mover
      </Button>
    </Specimen>
  )
}

export const foundations: LabPage[] = [
  {
    id: 'color',
    name: 'Color',
    intro: 'Casi todo es neutro. La amatista marca la acción y la selección, y nada más.',
    Demo: Colors,
    rules: [
      'Usa siempre la variable, nunca el código del color.',
      'Una sola acción en amatista sólida por zona.',
      'Acompaña cada color de estado con un icono o texto.',
    ],
    avoid: ['Amatista como decoración.', 'Degradados en la interfaz.', 'Colores nuevos dentro de una pantalla.'],
    code: `.aviso {\n  color: var(--danger);\n  background: var(--danger-soft);\n}`,
  },
  {
    id: 'tipografia',
    name: 'Tipografía y forma',
    intro: 'Letra compacta para trabajar con mucha información sin que se sienta apretada.',
    Demo: Type,
    rules: [
      'Mayúscula solo al inicio de la frase.',
      'Geist Mono solo en nombres de archivo, códigos e identificadores.',
      'Separaciones de la escala: 4, 8, 12, 16, 24, 32 y 48 px.',
    ],
    avoid: ['Mayúsculas, salvo la línea sobre el título de un modal.', 'Texto por debajo de 11 px.', 'Más de tres tamaños en un mismo panel.'],
    code: `h2 {\n  font-size: var(--text-lg);\n  margin-bottom: var(--space-3);\n}`,
  },
  {
    id: 'movimiento',
    name: 'Movimiento',
    intro: 'Se mueve lo que cambió por una acción, para entender de dónde sale y a dónde va.',
    Demo: Motion,
    rules: [
      'El movimiento responde a una acción o a un avance real.',
      'Cerrar es más rápido que abrir.',
      'Anima posición, escala y opacidad.',
      'Con movimiento reducido, todo cambia al instante.',
    ],
    avoid: ['Apariciones al cargar, salvo en la entrada.', 'Rebotes.', 'Bucles, salvo que algo esté cargando.'],
    code: `.panel {\n  transition: transform\n    var(--base) var(--ease);\n}`,
  },
]
