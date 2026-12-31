# Diseño del panel de administración

El panel (`/admin`, `/en/admin`) comparte el lenguaje visual del sitio público: Bebas Neue para
títulos, Space Grotesk para el cuerpo, JetBrains Mono para etiquetas y datos, bordes de 2 px,
acento naranja (`#ff3d00` en claro, `#ff6b35` en oscuro) y modo claro/oscuro con la clase `.dark`.

## Estructura

- `AdminShell.astro`: marco común de cada página (Layout, navegación, encabezado con eyebrow, `h1`,
  descripción y acciones, y ancho de contenido `narrow | medium | wide`). `ui` añade `AdminUiHost`
  (regiones `role=status/alert` y diálogo de confirmación, `window.AdminUI`).
- `AdminNav.astro`: navegación de secciones con `aria-current="page"` en la activa; en móvil se
  desplaza en horizontal. Incluye «Ver sitio» (nueva pestaña).
- `AdminIcon.astro`: iconos de línea decorativos (`aria-hidden`).
- Clases `adm-*` en `src/styles/global.css` (`@layer components`): botones (`adm-btn`,
  `-primary`, `-danger`, `-sm`), campos (`adm-input`, `adm-label`, `adm-help`, `adm-error`),
  avisos (`adm-alert`), filas de lista (`adm-row`, `adm-thumb`, `adm-actions`), insignias de estado
  (`adm-badge-*`), tarjetas de estadística (`adm-stat*`), acciones rápidas (`adm-action`), estado vacío
  (`adm-empty`) y títulos (`adm-title`, `adm-h2`, `adm-section-title`).
- `.font-display` fija su propio `font-size` fuera de capas, por eso los títulos del panel usan
  `adm-title`/`adm-h2` y no esa clase.

## Resumen

- Estadísticas: cuatro tarjetas de igual altura (Artistas, Lanzamientos, Temas, Publicados), número
  acotado con `clamp()` y `tabular-nums`; rejilla de 1, 2 y 4 columnas. Se retiró «Catálogo total» porque
  repetía las otras tres y su texto largo deformaba la rejilla.
- Acciones rápidas en dos grupos de tres:
  - **Contenido**: Artistas, Lanzamientos, Nuevo lanzamiento.
  - **Sistema**: Ajustes del sitio, Importación (archive.org), Migración a R2.
  «Nuevo artista» se eliminó de aquí por duplicada: ya existe el botón «+ Nuevo artista» en la lista de
  artistas, igual que «+ Nuevo lanzamiento» en la de lanzamientos. «Ver sitio» vive en la navegación.
- Estado del sistema: base de datos (la consulta del resumen acaba de funcionar), almacenamiento
  (binding `BUCKET` presente) y modo (demo/producción).

## Accesibilidad

Foco visible de 3 px con el acento, `aria-invalid` y `aria-describedby` en campos, errores con
`role="alert"`, confirmaciones con `<dialog>` modal (foco en «Cancelar», Esc, restauración del foco),
filtros con `aria-pressed`, nombres accesibles en botones repetidos («Editar Marea Baja») y colores
de estado con texto además de color. Lighthouse (resumen, claro y oscuro, escritorio y móvil): 100.

## Capturas

Carpeta `img/admin/` (1280×800 `-d-` y 375×812 `-m-`, claro y oscuro): `dash`, `artists`, `releases`,
`release` (formulario), `settings`, `import`. Estado anterior del resumen en `img/admin/antes/`.

| Antes | Después |
| --- | --- |
| ![Resumen antes](img/admin/antes/dash-d-light.png) | ![Resumen después](img/admin/dash-d-light.png) |
| ![Resumen móvil antes](img/admin/antes/dash-m-light.png) | ![Resumen móvil después](img/admin/dash-m-dark.png) |
