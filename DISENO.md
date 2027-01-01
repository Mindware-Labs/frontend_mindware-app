# Mindware App · Diseño

Todas las pantallas se arman con las piezas de `src/ui`. El **laboratorio** las muestra funcionando, con sus reglas y su código:

```powershell
npm --prefix mindware-app/frontend run dev
```

Se ejecuta desde `MindwareLabs` y se abre en <http://localhost:3000/laboratorio>.

## Dirección

El diseño es el del panel de **Plastifar** (`Dev/plastifar/web`), copiado con las piezas propias de esta app: fondo gris muy claro, tarjetas blancas que flotan, filetes finos, controles compactos y títulos en Onest. Ese proyecto solo se consulta; no se modifica.

Se copian formas, medidas, letra, movimiento y comportamiento. No se copian su logo, su nombre, sus datos ni su rojo y su verde: son la marca de un cliente. En su lugar van la amatista y el logo de Mindware Labs.

El logo es el de la web (`public/mindware-labs.webp`), completo y en morado. Va en la entrada, el menú y el laboratorio, sin cambiarle el color. Donde no cabe, en el menú contraído y la barra del teléfono, se ve solo el cerebro.

Por ahora solo hay modo claro.

### Avance

| Paso | Qué incluye | Estado |
|---|---|---|
| 1 | Colores, letra, esquinas y tiempos. Botones, campos, desplegables, modales, avisos, etiquetas, casillas y la entrada | Hecho |
| 2 | Menú lateral | Hecho |
| | Cabecera de pantalla, tablas, filtros y paginación | Hecho |
| 3 | Calendario, fecha, pestañas, paneles y estados vacíos | Hecho |
| 4 | Aplicarlo en cada pantalla | Hecho; falta verlo en el navegador |

### De dónde sale cada pieza

| Aquí | En Plastifar | Medidas |
|---|---|---|
| `tokens.css` | `src/index.css` | Tarjeta 16 px, modal 12 px, campo y botón 10 px |
| `Button` | `ui/Button.tsx` | 36 px; pequeño, 32 px. El destructivo va delineado |
| `TextField`, `PasswordField`, `TextArea` | `ui/Field.tsx`, `ui/fieldStyles.ts` | 32 px con letra de 12,5 px; etiqueta de 11,5 px en Onest |
| `SelectField` | `ui/Select.tsx` | Mismo campo; opción de 32 px |
| `PageHeader` | `app/ModuleHeader.tsx` | Barra de 56 px, título de 20 px |
| `Table` | `app/ListPanel.tsx`, `app/DataTable.tsx`, `app/TableSelectionBar.tsx` | Encabezado de 36 px en mayúsculas de 10,5 px |
| `Filters`, `SearchField` | `app/FilterDropdown.tsx`, `app/SearchInput.tsx` | 32 px; buscador, 260 px |
| `Pagination` | `app/Pagination.tsx` | Botones de 28 px; 10, 25 o 50 filas |
| `Tags` | `app/HeaderTag.tsx` | 24 px, esquina de 6 px |
| `Panel`, `Stats`, `EmptyState` | `DetailCard`, `StatTile`, `EmptyResult` | Esquina de 16 px |
| `DateField` | `DatePicker` | Panel de 276 px |
| `Modal`, `ConfirmModal` | `ui/Modal.tsx`, `ui/ConfirmDialog.tsx` | 512 px; confirmación, 448 px; con `size="ml"`, 640 px |
| `Notice`, `useToast` | `ui/Alert.tsx`, `ui/Toast.tsx` | El aviso breve sale arriba, al centro |
| `Badge` | `ui/Badge.tsx` | 20 px, esquina de 6 px |
| `Checkbox`, `Switch`, `Segmented` | `ui/SelectBox.tsx`, `ui/Switch.tsx`, `ui/SegmentedChoice.tsx` | Casilla de 18 px |
| `SideNav` | `app/Sidebar.tsx`, `app/MobileTopBar.tsx` | 240 px; contraído, 68 px. Opción de 34 px |
| `AccessPage` | `layouts/AuthLayout.tsx`, `pages/auth/LoginPage.tsx` | Tarjeta centrada de 420 px |

Plastifar usa Tailwind y esta app usa CSS Modules: se traducen los valores, no se instala la librería.

## Reglas

1. **Usar las piezas comunes.** Fuera de `src/ui` no se escriben `<button>`, `<input>`, `<select>`, `<textarea>`, `<table>` ni `<dialog>`. En ningún sitio se usan los campos de fecha u hora del navegador.
2. **Usar las variables.** Los colores solo se escriben en `src/styles/tokens.css`. Las medidas, esquinas y tiempos también salen de ahí.
3. **Si falta una pieza,** se crea en `src/ui`, se muestra en el laboratorio con sus reglas y después se usa.
4. **Una acción principal por pantalla o modal.**
5. **El color nunca va solo:** lo acompaña un icono o un texto.
6. **Todo funciona con teclado,** con el foco visible, y mide al menos 44 px en pantallas táctiles.

`npm run check`, dentro de `frontend`, comprueba los tipos y las reglas 1 y 2. Se ejecuta antes de dar por terminada una pantalla.

## Qué pieza usar

| Necesidad | Pieza |
|---|---|
| Acción | `Button` |
| Acción de solo icono, con nombre al señalar | `IconButton` |
| Acciones secundarias de la pantalla | `Menu`; con `text`, el botón lleva su nombre |
| Acciones de cada fila de una tabla | `RowActions` |
| Texto corto | `TextField` |
| Contraseña | `PasswordField` |
| Código de seis cifras | `CodeField` |
| Elegir un archivo | `FileButton` |
| Fecha | `DateField` |
| Hora | `TimeField` |
| Texto largo, con contador | `TextArea`. Empieza en una línea y crece con el texto, sin barra propia |
| Una opción entre muchas, con lista propia y animada | `SelectField` |
| Una opción que necesita explicación | `ChoiceCards`; con `tiles`, en fila y con el color de su formato. Cuatro van de dos en dos |
| Cambiar de vista, de 2 a 4 opciones | `Segmented` |
| Varias opciones a la vez | `Checkbox` |
| Encender algo al momento | `Switch` |
| Listado para comparar o actuar por lote | `Table` |
| Estado de una publicación | `StatusBadge` |
| Otra etiqueta | `Badge` |
| Bloque con título | `Panel`, siempre con `icon` |
| Cifras de un vistazo | `Stats`; con `compact`, los datos clave de una ficha |
| Estados con su cantidad, en la cabecera | `Tags` |
| Repartir bloques en columnas según el sitio | `Columns` y `Stack` |
| Datos de un elemento | `Details`. Con `strong` resalta el nombre de cada dato, como en las ventanas del calendario |
| Partes de un mismo elemento | `Tabs` |
| Crear, editar o una tarea corta | `Modal` |
| Consultar algo largo sin perder la pantalla | `Modal` con `size="side"` |
| Lo que le pasó a un elemento | `Timeline` |
| Acción que no se puede deshacer | `ConfirmModal` |
| Problema o aviso que permanece | `Notice` |
| Confirmación breve | `useToast` |
| Proceso con pasos reales | `Steps` |
| Formulario largo dividido en pasos | `Stepper`, con `Slide` para el contenido |
| Algo para leer, dividido en temas | `Chapters`, dentro de un `Modal` `lg` |
| Foto o iniciales de una persona | `Avatar` |
| Menú de la app | `SideNav` |
| Ir a otra pantalla con aspecto de botón | `ButtonLink` |
| Soltar o elegir varios archivos o una carpeta | `DropZone` |
| Ordenar las piezas de una publicación | `MediaStrip`; con `onSelect`, solo miniaturas |
| Reconocer una pieza en una lista | `Thumb` |
| Ver cómo quedará en Instagram | `PostPreview`; con `only`, la pieza en grande para editarla. Una historia llena el alto, con la cuenta encima y su interacción como etiqueta |
| Mes o semana con elementos que se mueven | `CalendarGrid` y `CalendarItem`. Los feriados van en `labels` |
| Decir el formato de una publicación | `KindBadge`: imagen azul, carrusel morado, reel rosa, historia turquesa. Verde, ámbar y rojo quedan para los estados |
| Filtrar una lista | `Filters`, `SearchField` y los campos con `compact` |
| Avance por partes hacia un total | `Progress`; con `inline`, en una línea junto a otros controles |
| Comparar dos versiones de un texto | `TextDiff` |
| Pantalla o lista sin contenido | `EmptyState` |
| Carga de contenido | `Skeleton` |

### Botones

Uno principal por zona; al lado, secundarios. Lo destructivo va en rojo delineado, porque el color pleno queda para la acción afirmativa. Con `problem`, el botón de envío cambia de color y dice en pocas palabras por qué no prosperó; se quita en cuanto la persona corrige. Si la explicación es larga, va en un `Notice`.

### Campos

Miden 32 px, la medida que Plastifar usa en casi todos sus formularios. Su contraseña de la entrada mide 40; aquí todos los campos son iguales.

La etiqueta va encima, pequeña y gris. El error sale debajo con icono y una sacudida breve. `required` pone el asterisco, como en la entrada; en los formularios largos se marcan solo los opcionales. `valid` muestra una palomita, y solo después de que la persona pase por el campo.

### Menú

`SideNav` agrupa las pantallas en General, Contenido y Administración. La opción actual lleva un fondo gris y una barra amatista que viajan hasta la siguiente. Al pie van la persona, que abre «Mi perfil», «Guía de la app» y «Cerrar sesión», y la campana de notificaciones.

La campana (`Bell`) sigue la de Plastifar: cuenta lo que falta por leer, se mece cuando llega algo y abre un panel junto al menú, sin cambiar de pantalla. Dentro (`notices/NoticesPanel.tsx`) van agrupadas por día, con «Todas» y «Sin leer»; al señalar una salen sus acciones. No hay una pantalla de avisos.

El botón junto al logo lo contrae a iconos, y se recuerda en ese navegador. Los iconos conservan su altura al plegarse, así que nada salta. Por debajo de 1024 px pasa a un cajón que abre la barra de arriba; se cierra al elegir, al tocar fuera o con Escape.

No se copian las familias desplegables de Plastifar: aquí hay nueve pantallas y caben todas a la vista.

### Ancho de las pantallas

Cada pantalla ocupa todo el espacio junto al menú, con 16 px de margen, sin ancho máximo ni centrado. Una tabla o un calendario crece entero. Los bloques cortos y los formularios van en `Columns`: dos o más columnas si caben a 27 rem cada una, y una si no. Así un campo no cruza un monitor ancho.

### Cabecera

`PageHeader` va primero en toda pantalla, de borde a borde, y se queda arriba al desplazarse (en pantallas bajas o estrechas, no). De izquierda a derecha: volver, título, estado, resumen, cambio de vista y acciones. `back` se usa en las pantallas que cuelgan de otra. Sus botones miden 32 px.

### Equipo y Auditoría

Una tarea delicada pide la contraseña de quien la hace, nunca la de otra persona, y el campo lo dice. Si además hay datos que llenar, la confirmación va en un segundo paso de la misma ventana, como al invitar.

En «Equipo», `Segmented` separa las personas de las invitaciones pendientes: una tabla por vista, nunca una debajo de otra. «Auditoría» es una tabla a todo el ancho con sus filtros encima. Como puede crecer sin límite, las páginas las reparte el servidor (`remote` de `Table`) y no se ordena por columnas. Pulsar una fila abre su detalle en `EntryModal`.

### Inicio

Contesta, en este orden: cómo está todo (`Stats` con `compact`: Instagram, próxima en salir, por aprobar y por preparar), qué hay que hacer, cómo va el mes, qué sale esta semana y qué pasó. «Por hacer» (`home/Todo.tsx`) es la única lista de pendientes: los avisos no van sueltos sobre la página. Cada fila dice qué pasa y lleva el botón que lo resuelve; primero lo urgente, en rojo, después lo que espera a alguien y al final lo que conviene adelantar. Un bloque sin nada que decir no se dibuja.

### Instagram

Sigue la forma de Inicio: `Stats` con `compact` (estado, próxima en salir, próximas 24 horas y límite), «Por resolver» solo si hay algo, y dos bloques de la misma altura: lo próximo en salir, y la cuenta con su clave y la parada de emergencia al pie. Sin avisos sueltos.

### Ficha de un elemento

La página de una publicación sigue la ficha del ticket de Plastifar. En la cabecera, `Segmented` cambia entre «Datos» y «Comentarios», con su cantidad; «Historial» abre un cajón a la derecha (`Modal` con `size="side"` y `Timeline`) y «Editar» es un `Menu` con `text` que reúne todas las acciones, sin tres puntos. Debajo, `Stats` con `compact` da lo primero que se busca: estado, fecha, formato y campaña; el lápiz de una tarjeta cambia ese dato ahí mismo. La ficha tiene dos zonas: a la izquierda lo que hay que saber y a la derecha cómo se ve. La izquierda se lee de arriba abajo, de lo más importante a lo menos: las tarjetas, «Por atender», solo si hay avisos o algo que corregir, el recorrido (`Steps` con `row`) y, al final, el texto con la nota interna al lado. Esos dos no llevan barra de desplazamiento: si no caben, se cortan y «Ver completo» los abre en una modal. La vista previa se queda a la derecha en las dos vistas, y las dos columnas terminan a la misma altura: lo que sobra se reparte dentro de los paneles, nunca queda un hueco debajo de uno. Los comentarios van en tarjetas ámbar y se escriben en su modal. Nada va suelto sobre la página.

La de una campaña sigue el mismo orden (`campaigns/CampaignSummary.tsx`): `Stats` con estado, fechas, publicadas y responsable; debajo, el objetivo con su mensaje y sus notas a la izquierda y «Avance y qué sigue» a la derecha; al final, sus publicaciones. «Editar» reúne las acciones y «Reanudar» solo sale si está en pausa.

Revisar una publicación usa esa misma ficha, con «Corregir», «Devolver» y «Aprobar» en la cabecera y el recorrido al final: aquí manda lo que hay que atender, qué cambió y el texto. En «Aprobaciones», las tarjetas dicen qué sigue y qué corre prisa; con sitio, la vista previa de la siguiente va a la derecha y la tabla, con `fill`, termina a su misma altura.

Aprobar es decidir cuándo sale: «Aprobar» abre `ApproveModal`, que pide día y hora o deja publicarla ahora. El servidor tampoco aprueba una sin fecha. Al crearla, el día y la hora son opcionales y van en «Organización»; se guardan solos con el borrador.

### Listados

`Table` lleva todo: filtros en `toolbar`, tarjeta blanca y pie con el total y las páginas.

- **Filtros:** sin elegir nada, cada uno muestra su nombre; después, lo elegido. «Limpiar» aparece solo si hay alguno. En el teléfono se abren en un modal.
- **Selección:** al marcar filas, sus acciones ocupan el sitio de los filtros. La casilla de arriba marca la página, y lo elegido en otras se conserva.
- **Páginas:** `noun` las activa y `pageKey` vuelve a la primera al cambiar los filtros. Auditoría y Avisos cargan más con «Ver más antiguos», porque el servidor los entrega por tramos.
- **Teléfono:** hasta 640 px, cada fila es una tarjeta y el orden se elige en una lista.

### Carga masiva

`Segmented`, en la cabecera, elige de dónde salen las publicaciones: un calendario o una carpeta. El título lo dice: «Carga masiva a partir de un calendario». Debajo van dos bloques de la misma altura: a la izquierda lo que se carga y a la derecha, más ancho, cómo se nombran los archivos, con sus ejemplos de dos en dos. Sus botones «Explicación» y «Convertir con IA» abren `PrepareModal`, con la misma forma que «Calendarios desde Excel»; el prompt ya lleva los códigos del calendario elegido; las cargas anteriores ocupan el ancho entero. En la de un calendario, la zona para soltar va arriba y se queda, porque se puede subir por partes; la tabla muestra todo lo planeado, tenga pieza o no, y `Tags` filtra por estado. Si el calendario ya tiene fotos guardadas, antes de subir más se dice cuántas y se puede ver lo guardado. Nunca se reemplaza una foto sin preguntar: `DecideModal` enseña la que está y la nueva, sin nada elegido de antemano. Al abrir una fila se ve la publicación como en Instagram (`PostPreview`) y cambia mientras se escribe; los datos van al lado en tres paneles: texto, fecha y formato, y lo que solo ve el equipo. Cada aviso sale junto a lo que lo arregla; la hora que propone la app no llena el campo, va en su propio aviso con «Elegir otra» y «Confirmar hora». Las acciones de una pieza van debajo de ella.

### Calendario

Las publicaciones son tarjetas blancas; el estado tiñe el icono y la hora. Lo que falta va con borde de guiones. Hoy lleva el número en un círculo amatista.

### Contraseña nueva

Se escribe dos veces, con `NewPasswordFields` (`app/NewPassword.tsx`). `PasswordStrength` muestra cuatro requisitos que se marcan al cumplirse, y el botón dice cuántos faltan. Son los de Plastifar, con 12 caracteres en lugar de 8. El servidor comprueba los mismos y además rechaza las fáciles de adivinar; ese motivo sale en el campo. Por eso, al completarlos, el medidor dice «Cumple todo» y no «Fuerte».

`SuccessSeal` cierra una tarea que ocupa la pantalla entera, como «Contraseña actualizada», que lleva sola a la entrada en 5 segundos. También cierra la ventana de guardar una carga masiva, que al terminar ofrece enviar lo guardado a revisión; si se deja para después, queda como botón en la cabecera.

### Correos

Usan la plantilla de Plastifar (`src/mail.rs`, en el repositorio del backend): logo arriba, tarjeta de 560 px con esquina de 16, línea corta, título, saludo, texto centrado y botón de 10 px. La advertencia «Si no fuiste tú» va al final, tras un filete. El logo viaja dentro del correo. Todos los correos de la app salen de esa plantilla.

### Modales

Cabecera y pie en gris muy claro, separados por filetes. `eyebrow` es una línea corta sobre el título que dice en qué módulo se está; se pone en todos. En el pie, cancelar va primero y la acción al final; en el teléfono se reparten el ancho. `ConfirmModal` lleva el icono de atención junto a la explicación.

Los formularios nunca llevan a otra pantalla. Miden 448 px (`sm`), 512 (`md`), 736 (`ml2`), 832 (`lg`) o 1152 (`xl`, con vista previa al lado).

Crear una publicación va en cuatro pasos: tipo, piezas, texto y organización. El tipo decide qué archivos se admiten; elegirlo no crea el borrador. Al editar se empieza por las piezas. Se puede ir a cualquiera, y «Enviar a revisión» sale en el último. La vista previa empieza cerrada; al abrirla se despliega a la derecha y la modal pasa de `ml2` a `xl`.

Publicación, campaña y carga de calendario conservan su dirección, pero se abren sobre la pantalla en la que se esté (`app/FormWindow.tsx`). Así funcionan los enlaces, el botón atrás y abrirlos desde un correo; en ese caso, detrás se ve su listado. Al cerrar, la pantalla de detrás se actualiza sola. Un formulario nuevo de ese tipo se añade a la lista `paths` de ese archivo.

- **Campaña** se guarda con el botón. Con cambios sin guardar, cerrar pregunta antes (`useDiscard`).
- **Publicación** se guarda sola mientras se escribe, y el pie dice cómo va. Su página es solo de lectura, con «Editar».

### Bienvenida

`welcome/Welcome.tsx` explica qué es la app en cinco temas. Sale sola la primera vez que alguien entra, encima de la pantalla; si hay un formulario abierto, espera a que se cierre. No llega con la pantalla, sino un momento después (`announce` en `Modal`): la ventana sube despacio y su contenido entra por partes. Al cerrarla se recoge hacia la persona, al pie del menú, que es donde se vuelve a abrir. Al cerrarla, el servidor lo recuerda y no vuelve a salir sola. Se abre otra vez en el menú de la persona, con «Guía de la app». Si cambia una pantalla, un estado o una regla, se actualiza también `welcome/chapters.tsx`.

### Desplegables

`SelectField` sustituye al desplegable del navegador en toda la app. La lista sale del campo, gira la flecha y se recoge al elegir; si no cabe debajo, se abre hacia arriba. Admite iconos, error, ayuda y campo desactivado.

Se usa con ratón, táctil o teclado: flechas, Inicio, Fin, Intro, Escape y tecleando el nombre. Dentro de un modal, Escape cierra primero la lista.

### Fecha y hora

`DateField` y `TimeField` se abren y se cierran como los desplegables. Comparten con ellos `usePopup`, que coloca el panel, lo anima y mantiene el foco en el campo. Un campo nuevo que abra un panel debe usarlo también.

- **Fecha:** se guarda como `AAAA-MM-DD`. La semana empieza en domingo y «hoy» es el día en República Dominicana. `min` y `max` bloquean días. Trae atajos: hoy, mañana, +3 días y +1 semana. Teclado: flechas, Inicio, Fin, RePág y AvPág, o el número del día.
- **Hora:** se guarda como `HH:MM` en 24 horas y se muestra con a. m. y p. m. Ofrece los minutos de cinco en cinco, pero tecleando admite cualquiera: «630», «1807», «a» o «p». Escape deshace el cambio.
- Si el campo es opcional, Suprimir o el botón del panel quitan el valor.

## Color

| Variable | Uso |
|---|---|
| `--accent`, `--accent-strong` | Acción principal y su estado al señalar |
| `--accent-soft`, `--accent-line` | Selección, borde y foco |
| `--canvas`, `--surface`, `--sunken` | Fondo, paneles y zonas hundidas |
| `--line`, `--line-strong`, `--line-control`, `--line-hover` | Separadores, botones, campos y su borde al señalar |
| `--focus-ring`, `--danger-ring` | Halo del campo enfocado |
| `--ink`, `--ink-soft`, `--ink-muted` | Texto principal, secundario y de apoyo |
| `--ok`, `--warn`, `--danger` y sus `-soft` y `-line` | Correcto, atención y error |

La amatista no decora. El único degradado es el velo de fondo de la entrada.

Los bordes de los campos son muy claros, como en Plastifar: el campo se reconoce por su etiqueta, y al señalarlo o enfocarlo el borde se marca.

## Tipografía

Onest en títulos, etiquetas de campo y etiquetas de estado; Geist en todo lo demás, a 13 px. Los números de tablas y contadores usan cifras de ancho fijo. Geist Mono queda para nombres de archivo, códigos e identificadores; sustituye a la Space Mono de la web porque se lee mejor en tamaños pequeños.

## Movimiento

| Variable | Tiempo | Uso |
|---|---|---|
| `--fast` | 160 ms | Señalar, pulsar y cerrar |
| `--window-in` / `--window-out` | 460 / 260 ms | Abrir y cerrar una modal: sube y se posa con `--ease-settle`, y el fondo se oscurece a la vez; al cerrar baja apenas y se desvanece. El cajón lateral entra y sale por su lado |
| `--announce-in` / `--announce-out` | 760 / 520 ms | Un anuncio que sale solo, como la bienvenida |
| `--base` | 280 ms | Abrir menús, desplegables, calendario, reloj y pestañas |
| `--slow` | 400 ms | Cambiar el tamaño de una modal y el contenido de unas pestañas. Completar un paso, mostrar un aviso o pasar de mes o semana en el calendario |

Se mueve lo que cambió por una acción o un avance real. Al cargar la página solo aparece la tarjeta de iniciar sesión. Entre «Iniciar sesión» y «Recuperar contraseña» la tarjeta y el logo se quedan: el contenido se desliza hacia donde se va, o al revés al volver, y la tarjeta toma su nueva altura en 380 ms. Durante ese paso ya se puede escribir y pulsar (`access/passage.tsx`). En `CalendarGrid`, al pasar de mes o de semana, los días entran por el lado hacia el que se avanza y los nombres de la semana se quedan; lo agendado se posa en su día en cascada, según van llegando los días. La pantalla pide antes el periodo anterior y el siguiente para que entre con el mes. En `Tabs` y `Segmented`, el fondo de la opción elegida se desliza hasta la siguiente. En `Tabs`, el contenido entra por el lado de la pestaña elegida; si una modal cambia de medida entre partes, se le pasa `stage` y crece o encoge con suavidad. Al entrar en una publicación, sus tarjetas y paneles suben en cascada, el recorrido se dibuja paso a paso y la vista previa llega desde la derecha, una sola vez. Con la flecha de volver, la ficha se va hacia la derecha en 300 ms. De Publicaciones a Carga masiva y al abrir una carga, lo que se deja se va hacia la izquierda en 240 ms (`onLeave`, `imports/open.ts`). Todas las pantallas comparten la entrada: la cabecera se queda, los bloques llegan desde la derecha uno tras otro y las tablas se despliegan fila a fila; en el calendario, día a día, y después se posa lo agendado. Al volver a la pantalla de la que se venía, entra desde la izquierda. Se ve una vez por visita y no al recargar ni al filtrar. Una pantalla nueva no tiene que hacer nada: lo ponen `entrance.ts` y `App.module.css`; `data-cascade` en un bloque reparte la entrada entre sus hijos y `data-own` la deja en sus manos. Por lo demás no hay apariciones, y los bucles se reservan para la carga. Con movimiento reducido en el sistema, los cambios son inmediatos.

## Textos

- El botón dice lo que hace: «Programar», no «Aceptar». El aviso repite el verbo: «Publicación programada».
- Un error explica qué pasó y cómo arreglarlo.
- Una pantalla vacía dice qué falta y ofrece el paso siguiente.
- Tuteo, frases cortas y mayúscula solo al inicio.
