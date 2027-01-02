# Arquitectura

Estado actual del código. Diagrama: [img/arquitectura.svg](img/arquitectura.svg), generado desde
[arquitectura.trama](arquitectura.trama).

## Visión general

Una sola aplicación Astro 5 en modo `server` con el adaptador `@astrojs/cloudflare`, desplegada en
Cloudflare Pages con Functions. Las páginas se renderizan en el servidor; React 18 se hidrata solo en
islas (reproductor, formularios del panel, importador, menú móvil, interruptor de tema).

```
Navegador ── Cloudflare Pages (Astro SSR + middleware)
                 ├── D1 (netlabel_db): catálogo, usuarios, sesiones, ajustes
                 ├── R2 (BUCKET): audio, portadas, imágenes
                 ├── archive.org: audio de respaldo y fuente de importación
                 └── YouTube (RSS): últimos videos de un canal
```

## Componentes

### Middleware (`src/middleware.ts`)

- Copia los bindings de `locals.runtime.env` a `locals.db` y `locals.bucket`.
- Lee la cookie `netlabel_session`, busca la sesión en D1 y deja el usuario en `locals.user`. Borra
  las sesiones vencidas.
- Rechaza con 403 las escrituras (no GET/HEAD/OPTIONS) bajo `/api/` que no sean del mismo origen
  (`Sec-Fetch-Site` o `Origin`): defensa CSRF además de `SameSite=Lax`.
- Añade a toda respuesta SSR CSP, `X-Frame-Options`, `Referrer-Policy`, `nosniff`,
  `Permissions-Policy` y HSTS (https); con `DEMO_MODE`, `X-Robots-Tag: noindex`. `public/_headers`
  cubre solo los estáticos.
- Exige rol `admin` en `/admin/**` y `/en/admin/**` (redirige) y `/api/admin/**` (401/403). Compara la ruta real y el
  patrón de ruta para que rutas codificadas no salten el control. `/api/admin/init` queda fuera del
  control de sesión porque se usa antes de que exista ningún usuario; se protege con su propio secreto.

### Autenticación (`src/pages/api/auth/`)

Propia, sin librería: contraseñas con `scrypt` (sal aleatoria, `sal:hash`) y sesiones en la tabla
`sessions` con vencimiento (7 días). La cookie `netlabel_session` es `httpOnly`, `SameSite=Lax` y
`Secure` en https; el store de sesión del cliente (`stores/auth.ts`) consulta `GET /api/auth/me`.
El login limita intentos con KV (`SESSION`) y el registro de artistas está apagado salvo
`ALLOW_ARTIST_REGISTRATION="true"`. Better Auth se probó y se retiró por incompatibilidad
con Workers.

### Primer administrador (`/api/admin/init`)

- Responde 404 si no está definido el secreto `ADMIN_INIT_TOKEN`.
- Exige la cabecera `X-Admin-Init-Token` con ese valor. La comparación es en tiempo constante
  (SHA-256 de ambos valores y `timingSafeEqual`); si no coincide, 403.
- Toma `email` y `password` del cuerpo JSON o, si faltan, de `ADMIN_EMAIL` y `ADMIN_PASSWORD`. La clave
  debe tener al menos 12 caracteres.
- Solo crea el usuario si la tabla `users` está vacía; si no, 409.
- No hay credenciales por defecto. Tras crear el admin conviene borrar el secreto.

### Páginas

- Públicas: portada, lanzamientos, artistas, acerca de, 404; versión inglesa bajo `/en/`.
- Panel: `/admin` (resumen, artistas, lanzamientos, ajustes, importación, migración a R2).
- Artista: `/register-artist`, `/artist/dashboard`, `/artist/releases`.
- Las páginas reales viven en `src/components/pages/` y las rutas de cada idioma las envuelven.

### API

El audio sin publicar (borrador, oculto, borrado o sin pista) solo se entrega a admin, con
`Cache-Control: private, no-store`; al resto se responde 404 (`src/lib/audio-access.ts`). El control es
de la aplicación: no cubre un acceso público `r2.dev` activado en el bucket.

| Ruta | Función |
|---|---|
| `/api/stream/[id]` | Audio desde R2; si falla, desde `fallbackUrl` (https, hosts permitidos). Sin publicar, solo admin. También acepta una clave R2 de audio, con la misma regla |
| `/api/files/[...path]` | Archivos de R2 con caché y ETag; solo imagen raster y audio inline, el resto como descarga. Audio sin publicar, solo admin |
| `/api/image/[...path]` | Proxy de imágenes de hosts permitidos (https, 10 MB, sin SVG) |
| `/api/auth/me` | Estado de sesión para el cliente |
| `/api/youtube/videos` | Últimos videos de un canal vía RSS |
| `/api/admin/*` | CRUD, ajustes, subida, importación, migración a R2 y de URLs |
| `/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/llms-full.txt` | SEO y agentes (ver «SEO, Open Graph y Markdown») |
| `/api/sitemap.xml` | Redirección 301 a `/sitemap.xml` |
| `/releases/[slug].md`, `/artists/[slug].md` (y `/en/...`) | Versión Markdown |

### Cliente

- `src/components/player/AudioPlayer.tsx`: reproductor con `transition:persist`, arrastrable, lista
  en `localStorage`. Las páginas le agregan pistas con `window.netlabel.addToPlaylist`.
- Nano Stores para estado compartido: sesión (`stores/auth.ts`) y tema (`stores/theme.ts`).
- `public/sw.js`: service worker. El HTML (navegaciones normales y las del ClientRouter, que piden
  la página con `fetch()`) va siempre a la red primero y la caché solo sirve sin conexión; los
  estáticos con hash usan caché primero; las rutas privadas y `/api/` no se cachean. El nombre de la
  caché lleva el commit y la hora del build (integración `swBuildId` en `astro.config.mjs`), así
  cada despliegue actualiza el SW y borra las cachés anteriores. `./clear-sw-cache.sh` sigue
  disponible para desarrollo.

## Datos

Esquema en `src/db/schema.ts`, migraciones en `migrations/0001`–`0011`.

- `releases` guarda también `cover_thumb_url` (WebP 400 px) y `cover_medium_url` (WebP 800 px), migración 0011; ver «Imágenes de portada».
- `artists`, `releases`, `release_artists` (N:M con rol), `tracks`.
- `users` (roles `admin` y `artist`), `sessions`.
- `site_settings`: identidad, textos, SEO, redes, logo y atribución del catálogo (`catalog_attribution`, `catalog_attribution_url`, migración 0010), editable desde `/admin/settings`. La atribución se muestra en el pie y en «Acerca de» solo si no está vacía; la URL pasa por `safeHttpUrl` (solo http/https).
- Cada pista tiene dos fuentes: `file_key_r2` (principal) y `fallback_url` (respaldo).
- `scripts/seed.sql`: datos ficticios para desarrollo; no crea usuarios.

## Importación

`src/lib/import-netlabel.ts` recibe un JSON con `items` (lanzamientos) y `audioFiles` (pistas), el
formato que produce `scripts/scrape-netlabel.py` desde una colección de archive.org. Crea artistas,
lanzamientos y pistas con `fallback_url` apuntando a archive.org. `migrate-to-r2` copia después el
audio a R2 sin borrar el respaldo. La muestra incluida está en `src/data/pueblo-nuevo-muestra.json`.

## Imágenes de portada

Las portadas originales (JPG de archive.org de 3 MB) no se sirven en las rejillas. `scripts/generate-cover-thumbs.mjs`
(`npm run thumbs:generate`) descarga cada original (solo archive.org y subdominios, o R2 si ya está en
`/api/files/`), genera WebP cuadrados de 400 y 800 px con `sharp`, los sube a R2 como
`covers/thumbs/<slug>-400.webp` y `-800.webp` y guarda las rutas `/api/files/...` en `releases`. Por
defecto opera en local; con `--remote` en producción. Opciones: `--dry-run`, `--limit N`, `--force`.

`src/components/CoverImage.astro` elige `miniatura 400 > 800 > miniatura de archive.org
(services/img/<id>, 180 px) > original > placeholder`, con `srcset` 400w/800w y `sizes` según las
columnas de cada rejilla. La página del lanzamiento usa la de 800 px (`variant="medium"`). Solo los
primeros 6 elementos de cada rejilla son `priority` (eager + `fetchpriority=high`). El contenedor
`.cover-frame` muestra un skeleton con pulso; un script global en `Layout.astro` marca `is-loaded`
(fade-in), cae al placeholder SVG si la imagen falla y se re-ejecuta en `astro:page-load`. Con
`prefers-reduced-motion` no hay pulso ni fade, y sin JS (sin clase `js` en `<html>`) la imagen se ve
siempre. La CSP (`img-src 'self' data: blob: https:`) no necesita cambios.

Portadas nuevas (importación o subida): no se generan miniaturas automáticamente (Workers no ejecuta
`sharp`); tras importar hay que correr `npm run thumbs:generate -- --remote`. Mientras tanto se usa el
respaldo de archive.org. Al cambiar `cover_url` desde el panel (`PUT /api/admin/releases/[id]`) se
borran las miniaturas para que se regeneren. Las imágenes de artistas (`artists.image_url`) las sube
el administrador y no vienen de archive.org, así que no tienen miniaturas propias (usan el mismo
componente para skeleton y fallback).

## Navegación y precarga

`Layout.astro` usa `<ClientRouter />` (antes `<ViewTransitions />`, obsoleto); el reproductor sigue
persistiendo con `transition:persist` y el script de tema reaplica la clase `dark` y `js` en
`astro:before-swap`. `astro.config.mjs` define `prefetch: { prefetchAll: true, defaultStrategy: 'hover' }`.
Los enlaces a `/admin`, `/login`, `/artist`, `/api` (también bajo `/en`) y con `download` llevan
`data-astro-prefetch="false"` (en el markup de `NavbarAuth` y por un script global para el resto).
`experimental.clientPrerender` se mantiene; es compatible con Astro 5.16.

## Dependencias principales

Astro 5, `@astrojs/cloudflare` 12, `@astrojs/react` 4, React 18, Tailwind CSS 4 (plugin de Vite),
Drizzle ORM 0.45, Nano Stores, React Hook Form con Zod, MDXEditor, `marked`, `lucide-react`,
`@dnd-kit`. `hono` está declarado pero el código no lo usa.

## Infraestructura

Configuración en `wrangler.toml`. Los recursos desplegados conservan el nombre anterior del proyecto
y no deben renombrarse:

| Recurso | Nombre |
|---|---|
| Proyecto (wrangler `name`) | `netlabel-web` |
| Proyecto de Pages usado por `npm run deploy` | `netlabel-web-astro` |
| D1 (binding `netlabel_db`) | `netlabel-db` |
| R2 (binding `BUCKET`) | `netlabel-media` |
| KV (binding `SESSION`) | por id; lo usa el adaptador de Astro para sesiones |

`wrangler.toml` no contiene secretos: solo ids de recursos y variables (`ENVIRONMENT`,
`USE_DIRECT_R2_URLS`). Los secretos (`ADMIN_INIT_TOKEN`, `ADMIN_PASSWORD`) se definen con
`wrangler pages secret put` o en `.dev.vars` en local. `R2_PUBLIC_URL` indica el dominio público del
bucket y no está en el código. R2 está en modo `remote = true`, por lo que el desarrollo local usa el bucket
real.

## SEO, Open Graph y Markdown para agentes

- **Metas** (`src/layouts/Layout.astro`): props opcionales `ogImage`, `ogImageWidth/Height`,
  `ogImageAlt`, `ogType` y `markdownHref`. Por defecto `og:image` es `/og.png` (1200×630,
  generada con `node scripts/build-og.mjs`) con URL absoluta desde `siteUrl`. Los lanzamientos usan
  `og:type=music.album` y su portada (`cover_medium_url` 800 px, luego miniatura 400 px, luego
  miniatura de archive.org; un SVG o la ausencia de portada cae a `/og.png`); los artistas, su imagen.
  `twitter:card` es `summary_large_image` con la imagen genérica y `summary` con portadas cuadradas.
  `twitter:site` se deriva de `twitterUrl` (x.com/twitter.com) y se omite si no hay usuario.
  También `og:image:alt`, `og:site_name`, `og:locale` y `og:locale:alternate`.
- **JSON-LD** (`components/seo/JsonLd.astro`, serializado con `jsonForScript`): `MusicAlbum` en
  lanzamientos (artistas, fecha, pistas como `ItemList` de `MusicRecording` con duración ISO 8601,
  licencia CC) y `MusicGroup` con sus `album` en artistas; el resto de páginas, `WebPage`, más
  `Organization`. Solo campos que existen en la BD.
- **Sitemap** (`src/pages/sitemap.xml.ts`): portada, listados, `about`, cada lanzamiento `published`
  sin borrar y cada artista sin borrar, en es y en, con `xhtml:link` y `lastmod` (`updated_at`).
- **robots.txt** (`src/pages/robots.txt.ts`, sustituye al estático): `Allow: /`, bloquea admin, login y
  `/api/` salvo `/api/files/` e `/api/image/` (portadas), y declara `Sitemap: <siteUrl>/sitemap.xml`.
  Con `DEMO_MODE` no se cierra nada: el `noindex` va en la cabecera `X-Robots-Tag` (middleware).
- **Markdown** (`src/lib/catalog.ts`, rutas `[slug].md.ts`): `text/markdown; charset=utf-8` con datos,
  licencia, pistas, enlaces y atribución del catálogo; la descripción se limpia de HTML crudo
  (`safeMarkdown`). 404 si no está publicado. `[slug].md` es más específico que `[slug]`, así que
  slugs con puntos siguen sirviendo HTML. Las páginas enlazan su `.md` con `rel="alternate"`.
- **llms.txt / llms-full.txt**: índice según llmstxt.org y catálogo concatenado (tope de 100
  lanzamientos y ~400 KB).
- **Caché y middleware**: estas respuestas llevan `Cache-Control: public, max-age=300` (el middleware
  solo toca HTML) y reciben las mismas cabeceras de seguridad y `X-Robots-Tag`. Los enlaces a
  `.md/.txt/.xml` quedan fuera del prefetch (`NO_PREFETCH` en Layout).

## Frontend: fuentes y panel admin

- Fuentes autoalojadas (Bebas Neue, Space Grotesk, JetBrains Mono; OFL, licencias en `public/fonts/LICENSE-OFL.txt`), `@font-face` con `font-display: swap` en `global.css`; la CSP ya no admite Google Fonts.
- Panel admin: mensajes y confirmaciones accesibles. Páginas Astro con `AdminUiHost.astro` + `public/js/admin-ui.js` (`window.AdminUI`: `notify`, `confirm` con `<dialog>`, errores por campo); islas React con `ui/Modal` y `ui/ConfirmDialog`. No se usa `alert()`/`confirm()`.
- Portadas: `src/lib/cover.ts` (fuentes de imagen) y `src/lib/cover-pick.ts` (elección de la portada frontal en archive.org; ver `docs/importar-netlabels.md`).

## Estructura

- `src/pages/`: rutas de Astro. Público en la raíz y en `en/`, panel en `admin/`, panel del artista
  en `artist/` y API en `api/` (`admin/`, `auth/`, `stream/`, `files/`, `image/`, `youtube/`).
- `src/components/`: componentes de Astro y React (`player/`, `admin/`, `pages/`, `ui/`, `seo/`).
- `src/db/`: esquema de Drizzle y cliente de D1.
- `src/lib/`: importación de netlabels, R2, Markdown, YouTube y utilidades.
- `src/i18n/`: textos en español e inglés.
- `src/data/pueblo-nuevo-muestra.json`: muestra de importación (ver abajo).
- `migrations/`: migraciones SQL de D1.
- `scripts/`: datos de ejemplo, importación, raspado de archive.org y migración de URLs.
- `docs/`: documentación ([índice](README.md)).

### Datos de ejemplo de Pueblo Nuevo

`src/data/pueblo-nuevo-muestra.json` contiene los metadatos públicos de tres lanzamientos del netlabel
chileno Pueblo Nuevo, tomados de archive.org y publicados con licencia CC BY-NC-SA 4.0. Los audios y
las portadas no están en el repositorio: se enlazan en archive.org. El importador del panel usa esta
muestra; para un catálogo completo se genera el JSON con `scripts/scrape-netlabel.py`.
