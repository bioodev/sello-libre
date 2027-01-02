# Límites

- Demo de portafolio, sin versiones publicadas. Para un uso real se recomienda otra arquitectura
  (estática con CMS en git): ver [ADR 0001](adr/0001-mantener-ssr-cloudflare-como-demo-vs-cms-git.md).
- Pruebas automatizadas solo del acceso al audio, y `tsc` no pasa limpio.
- Dependencias: OSV-Scanner (2026-12-30) bajó de 174 a 29 avisos; el resto exige Astro 6 (ver [docs/analisis/2026-12-30-osv-scanner.md](analisis/2026-12-30-osv-scanner.md)).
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
- Auditoría completa: [docs/analisis/2026-12-31-auditoria-seguridad.md](analisis/2026-12-31-auditoria-seguridad.md).
- Algunos nombres internos conservan el nombre antiguo del proyecto (binding `netlabel_db`, cookie
  `netlabel_session`, recursos de Cloudflare `netlabel-*`).
- `npm audit --omit=dev` reporta vulnerabilidades en dependencias (vite, ws, zod, hono, entre otras);
  varias requieren actualizar el adaptador de Cloudflare a una versión mayor.

## Pruebas

Solo hay pruebas automatizadas del control de acceso al audio. Las comprobaciones disponibles son:

- `npm test`: ejecuta las rutas de audio sobre SQLite en memoria y un bucket simulado (Node 22.15 o
  superior; no usa Cloudflare).
- `npm run build`: compila sin errores.
- `npm run typecheck`: hoy informa errores de tipos (sobre todo `locals.db as any` y cuerpos JSON sin
  tipar); el build no depende de él.
