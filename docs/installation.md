# Instalación, configuración y despliegue

Los pasos básicos están en el [README](../README.md#instalación).

## Primer administrador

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

## Configuración

Variables (ver [.env.example](../.env.example)). En Cloudflare se leen de `[vars]` en `wrangler.toml` o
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

Guía completa: [docs/despliegue-cloudflare-pages.md](despliegue-cloudflare-pages.md).
