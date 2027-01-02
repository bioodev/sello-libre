# Sello Libre

Sello Libre es una plataforma web para sellos y netlabels independientes que publican música libre o
con licencias Creative Commons. Reúne el catálogo de lanzamientos, las fichas de artistas y un
reproductor que sigue sonando mientras se navega. Corre en Cloudflare Pages con D1 y R2.

> **Estado: demo de portafolio.** Nació como propuesta para un sello independiente que no se
> concretó. Se mantiene como demostración con un catálogo de ejemplo de música Creative Commons
> (cada lanzamiento indica su licencia); no usar con cuentas ni datos personales reales.
> Por qué se conserva esta arquitectura y qué haría falta para un sello real:
> [ADR 0001](docs/adr/0001-mantener-ssr-cloudflare-como-demo-vs-cms-git.md).

![Licencia MIT](https://img.shields.io/badge/licencia-MIT-blue)
![Astro 5](https://img.shields.io/badge/astro-5-BC52EE)
![React 18](https://img.shields.io/badge/react-18-61DAFB)
![Tailwind CSS 4](https://img.shields.io/badge/tailwind-4-38BDF8)
![Cloudflare Pages](https://img.shields.io/badge/cloudflare-pages%20%C2%B7%20D1%20%C2%B7%20R2-F38020)

**Demo:** https://netlabel-web-astro.pages.dev (demo de portafolio; ver aviso en el sitio)

## Capturas

![Portada con los últimos lanzamientos](docs/img/portada.png)

![Catálogo agrupado por tipo de lanzamiento](docs/img/catalogo.png)

![Página de un lanzamiento con el reproductor flotante abierto](docs/img/reproductor.png)

Las capturas usan los datos ficticios de `scripts/seed.sql`.

## Qué hace

- **Catálogo y artistas.** Lanzamientos (álbum, EP, single) con número de catálogo, pistas, licencia
  y descripción en Markdown, y estado borrador, publicado u oculto. Fichas de artista con biografía en Markdown, foto y canal de YouTube opcional.
- **Reproductor persistente.** Flotante y arrastrable, con lista de reproducción. Sobrevive a la
  navegación (View Transitions) y guarda lista y posición en `localStorage`.
- **Doble fuente de audio.** `/api/stream/[id]` sirve desde R2 con soporte de rangos y, si falla o no
  hay archivo, desde la URL de respaldo (por ejemplo, archive.org).
- **Panel de administración.** CRUD de artistas y lanzamientos, ajustes del sitio (nombre, logo,
  textos, SEO, redes), subida de portadas y audio a R2.
- **Importación de netlabels.** Importa JSON generado desde colecciones de archive.org
  (`scripts/scrape-netlabel.py`) y migra el audio de archive.org a R2 conservando el respaldo.
- **Registro de artistas.** Cuentas con rol `artist`, separadas del rol `admin`.
- **Videos de YouTube.** Muestra los últimos videos de un canal a partir de su RSS público.
- **Bilingüe.** Español por defecto y rutas en inglés bajo `/en/`.
- **SEO.** `/sitemap.xml` (es/en con alternates y `lastmod`), `robots.txt` dinámico, metas Open Graph y
  Twitter por página (portada del lanzamiento o `/og.png`) y JSON-LD `MusicAlbum`/`MusicGroup`.
- **Agentes de IA.** `/llms.txt` y `/llms-full.txt`, y versión Markdown de cada lanzamiento y artista
  publicados añadiendo `.md` a la URL (`/releases/<slug>.md`, también bajo `/en/`).
- **PWA.** Manifiesto y service worker.
- **Diseño** minimalista en blanco y negro, con modo oscuro.

## Arquitectura

![Diagrama de arquitectura de Sello Libre](docs/img/arquitectura.svg)

El diagrama se genera con [Trama](https://github.com/bioodev/trama) desde [docs/arquitectura.trama](docs/arquitectura.trama).

Astro renderiza en el servidor (adaptador de Cloudflare) y React se usa en islas: reproductor,
formularios del panel e importador. El middleware lee la cookie de sesión, valida la sesión en D1 y
exige rol `admin` en `/admin`, `/en/admin` y `/api/admin`. El detalle está en
[docs/architecture.md](docs/architecture.md).

## Requisitos

- Node.js 22 (probado con 22.20) y npm.
- Wrangler, que se instala como dependencia de desarrollo.
- Una cuenta de Cloudflare para desplegar, o para `npm run dev` tal como está configurado (ver
  [Límites](#límites)).

## Instalación y uso

```bash
npm install
npm run db:migrate        # aplica migrations/ en la base D1 local
npm run db:seed           # datos ficticios de ejemplo (scripts/seed.sql)
npm run dev               # http://localhost:8788
```

### Primer administrador

`POST /api/admin/init` crea el primer admin. Está desactivado (responde 404) hasta que se define el
secreto `ADMIN_INIT_TOKEN`, exige ese mismo valor en la cabecera `X-Admin-Init-Token` (comparado en
tiempo constante; si no coincide, 403) y solo funciona mientras la tabla `users` está vacía.

En local, pon el secreto en `.dev.vars` (ignorado por git):

```bash
echo "ADMIN_INIT_TOKEN=$(openssl rand -hex 32)" >> .dev.vars   # reinicia el servidor después
```

Luego crea el admin con tu correo y una clave de al menos 12 caracteres:

```bash
curl -X POST http://localhost:8788/api/admin/init \
  -H "X-Admin-Init-Token: <valor de ADMIN_INIT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"email":"tu-correo@ejemplo.org","password":"una-clave-larga-y-unica"}'
```

Si el cuerpo va vacío, el endpoint usa `ADMIN_EMAIL` y `ADMIN_PASSWORD`. En producción, define el
secreto con `wrangler pages secret put ADMIN_INIT_TOKEN` y bórralo cuando el admin ya exista.

Otros comandos:

| Comando | Qué hace |
|---|---|
| `npm run build` | Compila a `dist/` para Cloudflare Pages |
| `npm run dev:build` | Compila y sirve con `wrangler pages dev` (más cercano a producción) |
| `npm run db:studio` | Abre Drizzle Studio |
| `npm run typecheck` | `tsc --noEmit` |
| `./dev-start.sh` | Mata procesos de wrangler y del puerto 8788, migra y levanta `dev:build` |

## Despliegue en Cloudflare

El sitio se despliega en **Cloudflare Pages** con Functions; no usa Netlify. La configuración de
bindings está en `wrangler.toml`.

1. Crear los recursos (una sola vez): una base D1, un bucket R2 y un namespace KV. Copiar sus ids en
   `wrangler.toml`.
2. Aplicar las migraciones en remoto: `npm run db:migrate:prod`.
3. Desplegar: `npm run deploy` (compila y ejecuta `wrangler pages deploy dist`). También sirve
   conectar el repositorio en el panel de Pages con comando `npm run build` y carpeta `dist`.
4. Definir el secreto `ADMIN_INIT_TOKEN`, crear el admin con `POST /api/admin/init` (ver
   [Primer administrador](#primer-administrador)) y borrar el secreto después.
5. En producción, definir `ENVIRONMENT=production` en el panel de Pages.

Bindings que espera el código:

| Binding | Recurso | Uso |
|---|---|---|
| `netlabel_db` | D1 | Catálogo, usuarios, sesiones, ajustes |
| `BUCKET` | R2 | Audio, portadas e imágenes |
| `SESSION` | KV | Lo exige el adaptador de Astro para sesiones; la app no lo usa |

Guía completa: [docs/despliegue-cloudflare-pages.md](docs/despliegue-cloudflare-pages.md).

## Configuración

Variables (ver [.env.example](.env.example)). En Cloudflare se leen de `[vars]` en `wrangler.toml` o
del panel de Pages, no de `.env`.

| Variable | Valor por defecto | Para qué |
|---|---|---|
| `ENVIRONMENT` | `development` | En `production` activa la protección contra hotlinking de `/api/files` |
| `USE_DIRECT_R2_URLS` | `false` | Con `true`, las subidas devuelven URLs públicas de R2 |
| `R2_PUBLIC_URL` | vacío | Dominio público del bucket (`https://pub-<id>.r2.dev`); admite varios separados por comas. Lo usan `USE_DIRECT_R2_URLS` y la migración o reversión de URLs |
| `ADMIN_INIT_TOKEN` | vacío (endpoint desactivado) | Secreto para `POST /api/admin/init` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | vacío | Datos del primer admin si no van en el cuerpo de la petición |
| `BASE_URL` | `http://localhost:8788` | Solo para `scripts/migrate-urls-to-worker.ts` |
| `SESSION_COOKIE` | vacío | Cookie de sesión de admin para el mismo script |

El nombre, el logo, los textos y las redes del sello se editan en `/admin/settings` y se guardan en
la tabla `site_settings`. Ahí mismo se configuran los créditos del catálogo (texto y URL opcional de la fuente), que se muestran en el pie y en «Acerca de».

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
- `docs/`: documentación ([índice](docs/README.md)).

### Datos de ejemplo de Pueblo Nuevo

`src/data/pueblo-nuevo-muestra.json` contiene los metadatos públicos de tres lanzamientos del netlabel
chileno Pueblo Nuevo, tomados de archive.org y publicados con licencia CC BY-NC-SA 4.0. Los audios y
las portadas no están en el repositorio: se enlazan en archive.org. El importador del panel usa esta
muestra; para un catálogo completo se genera el JSON con `scripts/scrape-netlabel.py`.

## Pruebas

Solo hay pruebas automatizadas del control de acceso al audio. Las comprobaciones disponibles son:

- `npm test`: ejecuta las rutas de audio sobre SQLite en memoria y un bucket simulado (Node 22.15 o
  superior; no usa Cloudflare).
- `npm run build`: compila sin errores.
- `npm run typecheck`: hoy informa errores de tipos (sobre todo `locals.db as any` y cuerpos JSON sin
  tipar); el build no depende de él.

## Límites

- Demo de portafolio, sin versiones publicadas. Para un uso real se recomienda otra arquitectura
  (estática con CMS en git): ver [ADR 0001](docs/adr/0001-mantener-ssr-cloudflare-como-demo-vs-cms-git.md).
- Pruebas automatizadas solo del acceso al audio, y `tsc` no pasa limpio.
- Dependencias: OSV-Scanner (2026-12-30) bajó de 174 a 29 avisos; el resto exige Astro 6 (ver [docs/analisis/2026-12-30-osv-scanner.md](docs/analisis/2026-12-30-osv-scanner.md)).
- `npm run dev` usa el bucket R2 remoto (`remote = true` en `wrangler.toml`), así que necesita
  `wrangler login`. Sin cuenta, cambiar a `remote = false` localmente para usar un R2 simulado.
- El panel del artista es básico y de solo lectura. El registro abierto de artistas está
  **desactivado por defecto** (`ALLOW_ARTIST_REGISTRATION="true"` lo habilita): activado, cualquiera
  puede reclamar un perfil de artista sin cuenta, sin verificación.
- Modo demo: `DEMO_MODE="true"` muestra el aviso de demo de portafolio (catálogo de ejemplo con música Creative Commons) y marca el sitio como
  `noindex`.
- La cookie de sesión (`netlabel_session`) es `httpOnly`, `SameSite=Lax` y `Secure` en https; el
  cliente conoce la sesión por `GET /api/auth/me`. El middleware rechaza escrituras `/api/` de otro
  origen (CSRF) y añade CSP y demás cabeceras.
- El login limita intentos con KV (8 por correo y 20 por IP cada 15 min); el bloqueo por correo
  puede usarse para molestar a una cuenta, y sin KV no hay límite.
- La CSP conserva `'unsafe-inline'` en scripts y estilos (Astro y las islas lo necesitan).
- `/api/image/<url>` es un proxy con lista de hosts (archive.org, ytimg.com y `REMOTE_ASSET_HOSTS`),
  solo https, máx. 10 MB y sin SVG.
- Auditoría completa: [docs/analisis/2026-12-31-auditoria-seguridad.md](docs/analisis/2026-12-31-auditoria-seguridad.md).
- Algunos nombres internos conservan el nombre antiguo del proyecto (binding `netlabel_db`, cookie
  `netlabel_session`, recursos de Cloudflare `netlabel-*`).
- `npm audit --omit=dev` reporta vulnerabilidades en dependencias (vite, ws, zod, hono, entre otras);
  varias requieren actualizar el adaptador de Cloudflare a una versión mayor.

## Autoría

Enrique Fernández Mora ([@bioodev](https://github.com/bioodev)). Construido con agentes de IA.

## Licencia

MIT. Los metadatos de `src/data/pueblo-nuevo-muestra.json` pertenecen a sus autores y se distribuyen
con su licencia Creative Commons original (CC BY-NC-SA 4.0).
