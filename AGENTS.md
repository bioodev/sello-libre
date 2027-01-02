# AGENTS.md

Guía operativa para agentes que trabajan en Sello Libre. El detalle está en [docs/](docs/README.md).

## Comandos

```bash
npm install
npm run db:migrate      # migraciones D1 locales
npm run thumbs:generate # miniaturas WebP de portadas (local; -- --remote en producción)
npm run db:seed         # datos ficticios (scripts/seed.sql)
npm run dev             # Astro en http://localhost:8788 (R2 remoto: requiere wrangler login)
npm test                # acceso al audio (node --test, sin Cloudflare; Node >= 22.15)
npm run build           # compila a dist/ (debe pasar antes de cada commit)
npm run typecheck       # tsc --noEmit (hoy con errores conocidos)
npm run og:build        # regenera public/og.png (1200x630; node scripts/build-og.mjs, descarga fuentes OFL)
npm run audit:osv       # vulnerabilidades de dependencias (requiere el binario osv-scanner)
```

Las pruebas (`test/`) cubren solo el acceso al audio. Despliegue: Cloudflare Pages (`npm run deploy`); no desplegar sin
pedido explícito.

## Estructura

- `src/pages/` rutas (público, `en/`, `admin/`, `artist/`, `api/`); `src/components/` Astro y React.
- `src/db/schema.ts` esquema Drizzle; `migrations/` SQL de D1 (numeradas, nunca editar una ya
  aplicada en producción salvo datos iniciales).
- `src/middleware.ts` sesión, control de acceso a `/admin`, `/en/admin` y `/api/admin`, CSRF y cabeceras de seguridad.
- `src/lib/seo.ts` (metas, licencias CC, Markdown seguro) y `catalog.ts` (consultas públicas y `.md`): usados por Layout, `sitemap.xml`, `llms.txt` y `[slug].md`.
- `src/lib/security.ts`, `sanitize.ts`, `session.ts`, `rate-limit.ts`: utilidades de seguridad (hosts permitidos, saneado de HTML, cookie, límite de intentos).
- `src/i18n/locales/{es,en}.json` textos; español por defecto.

## Reglas

- Bindings en `locals.runtime.env` (no `locals.env`). El binding de D1 se llama `netlabel_db`.
- React 18, no 19: React 19 falla en Workers (`MessageChannel`).
- En Drizzle usa `isNull(col)`, no `eq(col, null)`.
- En plantillas Astro evita `{}` anidados; usa atributos `data-*`.
- Los archivos se sirven por `/api/files/...` y el audio por `/api/stream/[id]`, no por URLs `r2.dev`.
- Toda ruta que entregue audio aplica `src/lib/audio-access.ts`: sin publicar, solo admin y sin caché.
- No cambies los nombres de recursos de `wrangler.toml` (worker, D1, bucket, KV): romperían el
  despliegue existente.
- Contenido de usuario mostrado con `set:html` pasa siempre por `sanitizeHtml`; las URLs de ajustes por `safeHttpUrl`. Las respuestas de error no incluyen `String(error)`.
- `.env`, `.dev.vars`, `.claude/` y bases locales no se versionan. Variables en `.env.example`.
- Documentación: raíz solo `README.md`, `AGENTS.md`, `LICENSE`; el resto en `docs/` en kebab-case.
  Planes en `docs/plans/AAAA-MM-DD-plan-tema.md`, análisis en `docs/analisis/`.
- El diagrama `docs/img/arquitectura.*` se regenera con Trama desde `docs/arquitectura.trama`.
