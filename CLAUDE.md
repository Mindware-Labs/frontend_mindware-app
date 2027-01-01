# Mindware App · Frontend

Aplicación interna de Mindware Labs. Leer antes de trabajar:

- [DISENO.md](DISENO.md): reglas de interfaz. Son obligatorias en toda pantalla.
- `../backend/REQUISITOS.md` y `../backend/TECNOLOGIA.md`: qué hace cada módulo y cómo está hecho.

Cada módulo se construye con backend y frontend a la vez, requisito por requisito. Son dos repositorios, uno al lado del otro: `backend_mindware-app` en `backend/` y `frontend_mindware-app` en `frontend/`. Un cambio que toque los dos lleva un commit en cada uno.

Al tocar el frontend:

1. Armar las pantallas con `src/ui`. Si falta una pieza, crearla ahí y añadirla al laboratorio (`src/lab`) antes de usarla.
2. Escribir colores solo en `src/styles/tokens.css`.
3. Ejecutar `npm run check` y `npm run build`, y revisar el resultado en el navegador.
4. No escribir `useMemo`, `useCallback` ni `memo` para ahorrar trabajo: lo hace el compilador de React al construir. Un componente que lea el reloj al pintarse (`today()`, `showAgo()`, `Date.now()`) a partir de un dato que no cambia lleva `'use no memo'` en su primera línea; sin él, la hora se quedaría fija.

No guardar claves en esta carpeta: OneDrive la sincroniza.
