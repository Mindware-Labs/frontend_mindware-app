import { CircleAlert, FileImage, ListOrdered, RefreshCw, Type } from 'lucide-react'
import { Details, Panel, Table } from '../../ui'
import css from '../calendar/Calendar.module.css'
import { Fields, type Field } from '../calendar/CalendarGuide'
import { Kind } from './FileGuide'
import type { Planned } from '../calendar/planned'
import { showDay } from '../dates'
import type { Format } from '../posts/post'

/* Dice lo mismo que comprueba el servidor en `backend/src/sheet.rs`, `routes/fill.rs` y `checks.rs`. Si allí cambia una regla, cambia aquí y en `prompts.ts`. */

type Step = readonly [title: string, text: string]
type Name = { format: Format; files: string; what: string }

const Steps = ({ steps }: { steps: readonly Step[] }) => (
  <Panel icon={ListOrdered} title="Paso a paso">
    <ol className={css.scenes}>
      {steps.map(([title, text], index) => (
        <li key={title}>
          <span>
            <b>{index + 1}</b>
          </span>
          <div>
            <strong>{title}</strong>
            <p>{text}</p>
          </div>
        </li>
      ))}
    </ol>
  </Panel>
)

const Names = ({ title, note, rows }: { title: string; note: string; rows: Name[] }) => (
  <section className={css.fields}>
    <h3>{title}</h3>
    <p>{note}</p>
    <Table
      caption={title}
      rows={rows}
      getId={({ format }) => format}
      rowLabel={({ files }) => files}
      columns={[
        { id: 'format', header: 'Formato', cell: ({ format }) => <Kind value={format} /> },
        { id: 'files', header: 'Ejemplo', cell: ({ files }) => <code className={css.wrap}>{files}</code> },
        { id: 'what', header: 'Qué lleva', cell: ({ what }) => <span className={css.wrap}>{what}</span> },
      ]}
      empty={null}
    />
  </section>
)

const Media = () => (
  <Panel icon={FileImage} title="Qué archivos valen">
    <Details
      strong
      items={[
        { label: 'Imágenes', value: 'JPG, PNG o WebP, de hasta 30 MB. Entre 4:5 y 1.91:1; por ejemplo, 1080 × 1350. Para una historia, 1080 × 1920.' },
        { label: 'Videos', value: 'MP4 o MOV con H.264 o HEVC, de hasta 300 MB, de 3 segundos a 15 minutos y de hasta 1920 px de ancho.' },
        { label: 'Reels', value: 'En vertical, 9:16. Con otra medida, Instagram puede recortarlos.' },
        { label: 'Historias', value: 'En vertical, 9:16. Su video dura de 3 a 60 segundos y pesa hasta 100 MB.' },
        { label: 'No valen', value: 'HEIC, AVIF, GIF, PDF ni un .zip sin descomprimir.' },
        { label: 'Cantidad', value: 'Hasta 1,000 archivos cada vez. Si son más, súbelos en partes.' },
      ]}
    />
  </Panel>
)

const nameFor = ({ code, format }: Planned) =>
  format === 'carrusel' ? `${code}-1.png, ${code}-2.png…` : format === 'reel' ? `${code}.mp4` : format === 'historia' ? `${code}.png o ${code}.mp4` : `${code}.png`

/** El código de cada publicación del calendario elegido y cómo queda su archivo. */
const Codes = ({ calendar, rows }: { calendar: string; rows?: Planned[] }) => (
  <section className={css.fields}>
    <h3>Los códigos de {calendar.toLowerCase()}</h3>
    <p>Salen del calendario que tienes elegido. Busca tu publicación y usa el nombre de la última columna.</p>
    <Table
      caption={`Códigos de ${calendar}`}
      noun={['publicación', 'publicaciones']}
      loading={!rows}
      rows={rows ?? []}
      getId={({ id }) => id}
      rowLabel={({ code, title }) => `${code} ${title}`}
      columns={[
        { id: 'code', header: 'Código', cell: ({ code }) => <strong>{code}</strong> },
        { id: 'title', header: 'Publicación', cell: ({ title }) => <span className={css.wrap}>{title}</span> },
        { id: 'day', header: 'Fecha', cell: ({ day }) => showDay(day) },
        { id: 'format', header: 'Formato', cell: ({ format }) => <Kind value={format} /> },
        { id: 'file', header: 'Nombra el archivo', cell: (row) => <code className={css.wrap}>{nameFor(row)}</code> },
      ]}
      empty={null}
    />
  </section>
)

/** Cómo nombrar lo que completa un calendario. Sin `calendar`, no hay códigos que enseñar. */
export const NamesHelp = ({ calendar, rows }: { calendar?: string; rows?: Planned[] }) => (
  <div className={css.form}>
    <Steps
      steps={[
        ['Busca el código de la publicación en tu calendario', 'Cada publicación del calendario tiene el suyo, como P1 o P2. Es el de la columna «Código» del Excel con el que cargaste el calendario; aquí no se inventa uno nuevo.'],
        ['Ponle ese mismo código al archivo', 'La foto de la publicación P1 se llama P1.png. El código va siempre al principio del nombre. En un carrusel, añade el número de cada pieza.'],
        ['Súbelos', 'Todos juntos o por partes, sueltos o en carpetas. Cada uno va a su publicación.'],
        ['Revisa y guarda', 'Verás cada publicación con su pieza. Nada se guarda hasta que lo confirmas, y nada sale en Instagram sin aprobarse.'],
      ]}
    />
    {calendar && <Codes calendar={calendar} rows={rows} />}
    <Names
      title="Un nombre para cada formato"
      note="P1, P2, P3 y H1 son ejemplos: usa los códigos de tu calendario."
      rows={[
        { format: 'imagen', files: 'P1.png', what: 'Una sola imagen.' },
        { format: 'carrusel', files: 'P2-1.png, P2-2.png, P2-3.png', what: 'De 2 a 20 imágenes o videos. El número marca el orden.' },
        { format: 'reel', files: 'P3.mp4, P3-portada.png', what: 'Un solo video. La portada es opcional.' },
        { format: 'historia', files: 'H1.png', what: 'Una sola imagen o un solo video, en vertical.' },
      ]}
    />
    <Panel icon={Type} title="Cómo se lee el nombre">
      <Details
        strong
        items={[
          { label: 'Separadores', value: 'Después del código vale un guion, un guion bajo o un espacio: P2-1, P2_1 o P2 (1).' },
          { label: 'Mayúsculas', value: 'No importan: p1.PNG es lo mismo que P1.png.' },
          { label: 'Orden', value: 'El número va justo después del código. P2-2 va antes que P2-10.' },
          { label: 'Con carpetas', value: 'Si la carpeta empieza por el código, como P2-preguntas, dentro basta con 1.png, 2.png y portada.png.' },
          { label: 'No se reconoce', value: 'IMG_2041.png o «portada P3.png», porque no empiezan por un código del calendario.' },
        ]}
      />
    </Panel>
    <Media />
    <Panel icon={RefreshCw} title="Si ya había una foto">
      <Details
        strong
        items={[
          { label: 'La misma', value: 'No cambia nada.' },
          { label: 'Una distinta', value: 'Te enseñamos las dos y decides cuál se queda.' },
          { label: 'Ya publicada', value: 'No se puede cambiar.' },
        ]}
      />
    </Panel>
    <Panel icon={CircleAlert} title="Si algo no encaja">
      <Details
        strong
        items={[
          { label: 'Sin código', value: 'El archivo queda aparte y puedes elegir a mano de qué publicación es.' },
          { label: 'Un archivo falla', value: 'Los demás se cargan. Su publicación dice qué pasó.' },
        ]}
      />
    </Panel>
  </div>
)

const columns: Field[] = [
  { name: 'Código', need: 'si', what: 'El mismo con el que empieza su carpeta.', example: '01' },
  { name: 'Caption', need: 'si', what: 'El texto que se publica, con sus hashtags. Hasta 2,200 caracteres. Una historia no lleva. La celda puede ir vacía, pero la columna tiene que estar.', example: '5 preguntas antes de cotizar tu app. #software' },
  { name: 'Fecha', need: 'recomendada', what: 'El día en que sale. Sin ella, la pones después.', example: '06/01/2027' },
  { name: 'Hora', need: 'no', what: 'Hora de República Dominicana. Sin ella, te proponemos una.', example: '12:30 PM' },
  { name: 'Formato', need: 'no', what: 'Imagen, Carrusel, Reel o Historia. Sin él, se deduce de los archivos; una historia hay que indicarla.', example: 'Carrusel' },
  { name: 'Campaña', need: 'no', what: 'El nombre de una campaña que ya exista.', example: 'Presentación de enero' },
  { name: 'Texto alternativo', need: 'no', what: 'Describe la primera imagen para quien no puede verla.', example: 'Dos pantallas con una tabla' },
  { name: 'Notas', need: 'no', what: 'Solo las ve el equipo.', example: 'Revisar la última lámina' },
  { name: 'Interacción', need: 'no', what: 'Encuesta, pregunta o enlace de una historia. Si la lleva, la publica una persona; si no, sale sola.', example: 'Encuesta: Sí / No' },
]

/** Cómo se arma la carpeta de un mes, de principio a fin. */
export const FolderHelp = () => (
  <div className={css.form}>
    <Steps
      steps={[
        ['Descarga la plantilla y llénala', 'Una fila por publicación, con su código y su texto.'],
        ['Crea una subcarpeta por publicación', 'Al lado del Excel. Su nombre empieza por el código: 01-ideas-en-software.'],
        ['Pon dentro sus fotos o su video', 'Numerados en su orden: 1.png, 2.png, 3.png.'],
        ['Suelta la carpeta completa', 'Verás todo junto antes de guardar. Entra como borrador y nada se publica sin aprobarse.'],
      ]}
    />
    <Names
      title="Qué va en cada subcarpeta"
      note="La subcarpeta ya lleva el código, así que los archivos solo llevan su número."
      rows={[
        { format: 'imagen', files: '01-ideas/1.png', what: 'Una sola imagen.' },
        { format: 'carrusel', files: '02-excel/1.png, 2.png, 3.png', what: 'De 2 a 20 imágenes o videos. El número marca el orden.' },
        { format: 'reel', files: '03-cerebro/1.mp4, portada.png', what: 'Un solo video. La portada es opcional.' },
        { format: 'historia', files: '04-encuesta/1.png', what: 'Una sola imagen o un solo video, en vertical.' },
      ]}
    />
    <Fields
      title="El Excel: hoja «Publicaciones»"
      note="Un archivo .xlsx, uno solo por carpeta y de hasta 200 filas. El orden de las columnas no importa, pero sus nombres sí."
      caption="Columnas de la hoja Publicaciones"
      rows={columns}
    />
    <Media />
    <Panel icon={RefreshCw} title="Sin Excel">
      <Details
        strong
        items={[
          { label: 'Con subcarpetas', value: 'Cada una es una publicación, aunque su nombre no lleve código.' },
          { label: 'Imágenes sueltas', value: 'Cada una es una publicación. Después les pones fecha y texto.' },
        ]}
      />
    </Panel>
    <Panel icon={CircleAlert} title="Si algo no encaja">
      <Details
        strong
        items={[
          { label: 'Sin su fila', value: 'Una subcarpeta con un código que no está en el Excel no se carga. Te decimos cuál es.' },
          { label: 'Sin su carpeta', value: 'La fila entra, pero avisa de que falta su foto o su video.' },
          { label: 'Archivos sueltos', value: 'Si hay Excel, lo que está fuera de las subcarpetas no se carga.' },
          { label: 'Dos Excel', value: 'No se carga nada. Deja solo uno.' },
        ]}
      />
    </Panel>
  </div>
)
