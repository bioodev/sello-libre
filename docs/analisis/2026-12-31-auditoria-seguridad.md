# Auditoría de seguridad para la demo pública

- **Fecha:** 2026-12-31
- **Alcance:** `src/middleware.ts`, `src/pages/api/**`, `src/pages/admin/**`, `src/pages/artist/**`,
  componentes que muestran contenido de usuario, `public/sw.js`, `wrangler.toml`, `dist/`.
- **Método:** lectura de código y pruebas locales (`wrangler pages dev dist` con D1 y R2 locales,
  curl y Playwright). No se tocó producción.
- **Estado:** corregido (C), aceptado para demo (A), pendiente (P). Las líneas son del código previo
  a las correcciones.

## Hallazgos

| # | Sev. | Hallazgo | Ruta y línea | Escenario de abuso | Estado |
|---|---|---|---|---|---|
| 1 | Alta | Registro de artistas abierto: cualquiera reclama un perfil sin cuenta y ve sus lanzamientos (también borradores). | `api/auth/register-artist.ts` (todo), `register-artist.astro` | Un anónimo registra un correo contra el artista de otro y obtiene sesión `artist`. | C: desactivado salvo `ALLOW_ARTIST_REGISTRATION="true"`; endpoint y página dan 404; clave mínima 12; límite por IP. |
| 2 | Alta | Borradores, ocultos y borrados visibles por URL y por ID de pista. | `ReleasePage.astro:17-21`, `ArtistPage.astro:39-46`, `api/stream/[key].ts:35-39`, `sitemap.xml.ts:27` | Adivinar `/releases/<slug>` o `/api/stream/<id>` de un lanzamiento no publicado; el sitemap listaba los slugs. | C: solo `published` y no borrado; el admin ve todo; sitemap solo publicados. |
| 3 | Alta | XSS almacenado: markdown/HTML sin sanear (`marked` deja pasar HTML crudo; la importación desde archive.org trae HTML de terceros). | `ui/Markdown.astro:10`, `lib/markdown.ts`, `admin/MarkdownEditor.tsx:85` | Una descripción con `<script>` o `<img onerror>` se ejecuta en el origen del sitio y roba la sesión (la cookie era legible). | C: lista blanca con `xss` en `markdownToHtml` y en `Markdown.astro`; sin scripts, manejadores ni `javascript:`. |
| 4 | Alta | Cookie de sesión sin `httpOnly` y `Secure` dependiente de `process.env.NODE_ENV`. | `sign-in/email.ts:74`, `register-artist.ts:98`, `stores/auth.ts` | Cualquier XSS lee `document.cookie`; en Workers `NODE_ENV` puede no existir y la cookie viaja sin `Secure`. | C: `httpOnly`, `SameSite=Lax`, `Secure` si la petición es https; el cliente usa `GET /api/auth/me`. |
| 5 | Alta | Proxy de imágenes abierto (SSRF): cualquier URL, sigue redirecciones, sin límite de tamaño. | `api/image/[...path].ts:36-72` | `/api/image/https://host-interno/...` o un host propio redirigiendo; consumo de ancho de banda. | C: https, lista de hosts (archive.org y subdominios, ytimg.com, `REMOTE_ASSET_HOSTS`), redirecciones revalidadas, 10 MB, solo jpeg/png/gif/webp/avif, nunca SVG. |
| 6 | Alta | Subidas: se aceptaba cualquier `image/*` (SVG) y la extensión salía del nombre del cliente; `/api/files` servía el `Content-Type` guardado. | `admin/upload.ts:20-45`, `files/[...path].ts:39` | Un admin comprometido (o un fallo de control) sube SVG/HTML y se sirve inline en el mismo origen: XSS. | C: lista blanca de tipos de audio e imagen raster, extensión por tipo; `/api/files` sirve inline solo imagen raster y audio; el resto `octet-stream` + `attachment`; `nosniff` y CSP `sandbox` siempre. |
| 7 | Media | CSRF sin defensa más allá de `SameSite`. | todos los POST/PUT/DELETE de `/api/` | Formulario desde otro sitio (o subdominio hermano, mismo "site") que ejecute acciones con la cookie. | C: el middleware rechaza (403) escrituras con `Sec-Fetch-Site` distinto de `same-origin`/`none` o `Origin` ajeno. Sin ambos encabezados (curl) se permite: no hay riesgo de navegador. |
| 8 | Media | Login: sin límite de intentos y diferencia de tiempo si el usuario no existe. | `sign-in/email.ts:39-61` | Fuerza bruta de claves; enumeración de cuentas por tiempo. | C: KV `SESSION`, 8 fallos por correo y 20 por IP en 15 min (429); hash ficticio para igualar tiempos; mensaje genérico. A: el bloqueo por correo permite molestar a un admin 15 min; el contador no es atómico. |
| 9 | Media | `String(error)` en respuestas JSON. | 20 sitios en `api/admin/**`, `api/artist`, `api/auth` | Filtra rutas, SQL y mensajes internos. | C: solo mensajes genéricos; el detalle va a `console.error`. |
| 10 | Media | `/api/stream/<clave>` leía cualquier clave del bucket; el audio de respaldo (`fallbackUrl`) se pedía a cualquier URL. | `stream/[key].ts:15-31, 63-82`; `admin/migrate-to-r2.ts:59` | Leer `evil/x.html`, claves ajenas; usar `fallbackUrl` como proxy a un host interno. | C: solo claves con prefijo `track/` o `tracks/`, tipo de audio forzado; el respaldo solo https a hosts permitidos con redirecciones validadas. |
| 11 | Media | Sin cabeceras de seguridad. | (ausentes) | Clickjacking, MIME sniffing, sin CSP. | C: middleware (SSR) y `public/_headers` (estáticos): CSP aplicada (sin violaciones en pruebas), `X-Frame-Options`, `Referrer-Policy`, `nosniff`, `Permissions-Policy`, HSTS en https. A: la CSP conserva `'unsafe-inline'` en scripts porque Astro y las islas lo necesitan. |
| 12 | Media | Service worker cacheaba HTML (incluido `/admin`) con "cache first". | `public/sw.js:51-80` | En un equipo compartido, tras cerrar sesión quedaban páginas del panel disponibles; versiones antiguas servidas. | C: no cachea rutas privadas ni `/api/`, navegaciones por red, versión de caché 2. |
| 13 | Media | JSON-LD con `set:html` y `JSON.stringify` sin escapar `<`. | `seo/JsonLd.astro:115` | Un nombre o bio con `</script><script>` rompe el bloque y ejecuta código. | C: `jsonForScript` escapa `<`, `>`, `&`. |
| 14 | Media | Enlaces de redes y ajustes sin validar (`javascript:`), `siteUrl` inválido tumba el sitio (`new URL`). | `Footer.astro:86-107`, `admin/settings.ts:56` | Un `javascript:` en "Twitter" ejecuta código al hacer clic; un `siteUrl` roto da 500 en todas las páginas. | C: validación al guardar (http/https, longitudes) y `safeHttpUrl` al mostrar. |
| 15 | Media | `innerHTML` con datos de la API en el panel de artista. | `artist/dashboard.astro:88-113`, `artist/releases/index.astro:56-81` | Un título con HTML se ejecuta en la sesión del artista. | C: escape. |
| 16 | Baja | `/api/youtube/videos`: `channelId` sin validar entra en la URL del RSS (host fijo, solo inyección de parámetros). | `youtube/videos.ts:48` | `channelId=x&foo=bar`; `limit` sin tope. | C: regex `UC` + 22 caracteres, `limit` 1-15. No es SSRF: el host es fijo. |
| 17 | Baja | `GET /api/auth/sign-out` cerraba sesión. | `sign-out.ts:28` | `<img src="/api/auth/sign-out">` desde otro sitio. | C: solo POST. |
| 18 | Baja | Cambio de clave (admin) sin validar ni invalidar sesiones. | `admin/reset-password.ts` | Una sesión robada sobrevive al cambio. | C: 12+ caracteres y cierra las sesiones de esa cuenta. |
| 19 | Baja | `/api/admin/init` devolvía el correo en la respuesta. | `admin/init.ts:89` | Eco del dato enviado por quien tiene el token; ninguna filtración de otros usuarios. | C: se quitó. Verificado: 404 sin secreto, 403 con token incorrecto o ausente, 409 si ya hay usuarios, comparación en tiempo constante. |
| 20 | Baja | `robots.txt` solo dinámico en `/api/robots.txt`. | `api/robots.txt.ts` | Los rastreadores no lo ven y indexan `/login`, `/admin`. | C: `public/robots.txt`; en `DEMO_MODE` además `X-Robots-Tag: noindex`. |
| 21 | Baja | Cookie con nombre antiguo y sin prefijo `__Host-`. | `lib/session.ts` | Sin impacto directo. | A: cambiar el nombre rompería sesiones; documentado en AGENTS.md. |
| 22 | Baja | Registro (si se activa): el mensaje "Email already registered" enumera cuentas; el reclamo de perfiles sigue sin verificación. | `register-artist.ts` | Solo con `ALLOW_ARTIST_REGISTRATION="true"`. | A: por eso está apagado por defecto. |
| 23 | Baja | Las rutas de lectura pública de R2 no distinguen borradores: `/api/files/<clave>` sirve cualquier objeto si se conoce la clave. | `files/[...path].ts` | Las claves subidas desde el panel llevan UUID, pero las migradas desde archive.org son `tracks/<lanzamiento>/<pista>.mp3` (adivinables). | C (2027-01-02) para audio: sin publicar, solo admin (`lib/audio-access.ts`), también en `/api/stream/<clave>`. A: portadas e imágenes siguen sin distinguir borradores. |
| 24 | Info | Dependencias: OSV bajó de 174 a 29 avisos (2026-12-30, ver [análisis OSV](2026-12-30-osv-scanner.md)); el resto exige Astro 6 y adaptador mayor. Se añadió `xss` (sin avisos conocidos en esta fecha). | `package.json` | Vulnerabilidades de Astro/Vite/Hono en producción. | A: pendiente la migración mayor; reevaluar con `npm run audit:osv`. |

## Revisado sin hallazgo

- **Control de acceso:** `/api/admin/*` exige rol `admin` en el middleware para todos los métodos
  (probado: artista da 403 en GET, DELETE y POST; anónimo 401). `/admin/**` redirige. La excepción
  `/api/admin/init` tiene su propio secreto. `/api/artist/releases` filtra por `users.artistId` de la
  sesión (no recibe ID del cliente): sin IDOR.
- **Sesiones:** 7 días, el token se regenera en cada login (sin fijación), el logout borra la fila
  en D1 y la cookie.
- **Secretos:** `git grep` no encuentra secretos; el bundle del cliente no usa variables `PUBLIC_*`.
  `wrangler.toml` contiene IDs de recursos (no son secretos). `.env`, `.dev.vars` y `.wrangler/`
  están ignorados.
- **Astro `security.checkOrigin`** (activo por defecto) ya rechaza POST de formulario de otro origen;
  el middleware lo extiende a JSON.

## Riesgos aceptados para la demo

1. CSP con `'unsafe-inline'` en scripts y estilos (necesario para Astro, islas y Tailwind).
2. Bloqueo de login por correo (15 min) como posible molestia; contador de KV no atómico y sin KV
   no hay límite (fail-open).
3. Rutas `/api/files` públicas por clave.
4. Dependencias con 29 avisos OSV pendientes de Astro 6.
5. Un admin sigue pudiendo guardar HTML en descripciones: se sanea al mostrarlo, no al guardarlo.
6. Nombre de cookie y de recursos conservan el nombre antiguo del proyecto.
