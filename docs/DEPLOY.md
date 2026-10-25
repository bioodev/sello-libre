# Guía de Despliegue en Cloudflare Pages

## Problema Actual

El error de despliegue se debe a que Cloudflare Pages está intentando ejecutar:
```bash
npm run build && npx wrangler versions upload
```

**`wrangler versions upload` es para Workers, NO para Pages.**

## Solución 1: Configurar en Dashboard de Cloudflare (RECOMENDADO)

1. Ve a [Cloudflare Dashboard](https://dash.cloudflare.com/)
2. Navega a **Pages** → tu proyecto **netlabel-web**
3. Ve a **Settings** → **Builds & deployments**
4. Edita la configuración:

### Build settings
```
Framework preset: None (o Astro si está disponible)
Build command: npm run build
Build output directory: dist
Root directory: /
```

### Environment variables (Production & Preview)
```
NODE_VERSION = 22.22.0
ENVIRONMENT = production
USE_DIRECT_R2_URLS = false
```

**IMPORTANTE:** NO incluyas `&& npx wrangler versions upload` en el build command.

## Solución 2: Deploy Manual desde CLI

Si prefieres hacer deploy manual o desde CI/CD:

```bash
# 1. Build local
npm run build

# 2. Deploy con wrangler
npm run deploy
# o directamente:
npx wrangler pages deploy dist --project-name=netlabel-web
```

## Deploy Automático con Git

Una vez configurado correctamente en el Dashboard:

1. Haz push a tu repositorio de Git:
```bash
git add .
git commit -m "Fix deployment configuration"
git push origin main
```

2. Cloudflare Pages detectará automáticamente el push y ejecutará:
   - `npm install`
   - `npm run build`
   - Deploy automático del directorio `dist/`

## Verificar Bindings en Producción

Asegúrate de que los bindings estén configurados en Cloudflare Pages:

### En Settings → Functions
Verifica que estén vinculados:
- **D1 Database**: `netlabel_db` → `netlabel-db`
- **R2 Bucket**: `BUCKET` → `netlabel-media`
- **KV Namespace**: `SESSION` → (tu KV namespace)

### Crear bindings si no existen

Si los bindings no aparecen automáticamente:

1. **D1 Database:**
```bash
wrangler d1 create netlabel-db
# Anota el database_id y actualiza wrangler.toml
```

2. **R2 Bucket:**
```bash
wrangler r2 bucket create netlabel-media
```

3. **KV Namespace:**
```bash
wrangler kv namespace create SESSION
# Anota el id y actualiza wrangler.toml
```

## Migraciones de Base de Datos en Producción

Después del primer despliegue, ejecuta las migraciones:

```bash
# Aplicar migraciones a producción
npm run db:migrate:prod

# Verificar que se aplicaron
npm run db:check:prod
```

## Agregar Datos de Prueba

Después de aplicar migraciones, agrega datos de prueba:

```bash
# 1. Crear admin user (OBLIGATORIO)
curl -X POST https://tu-sitio.pages.dev/api/admin/init

# 2. Agregar datos (OPCIONAL - elige una)
# Opción A: Seed básico (3 artistas, 3 releases)
npm run db:seed:prod

# Opción B: Datos completos de Pueblo Nuevo (recomendado)
# Ver SEED_PRODUCTION.md para instrucciones detalladas
```

Ver `SEED_PRODUCTION.md` para guía completa de cómo poblar la base de datos.

## Troubleshooting

### Error: "Invalid binding"
- Verifica que los nombres de los bindings en `wrangler.toml` coincidan con los del Dashboard
- Los bindings deben estar en Settings → Functions del proyecto Pages

### Error: "Missing entry-point"
- NO uses `wrangler versions upload` para Pages
- Usa `wrangler pages deploy dist` en su lugar

### Build falla por memoria
- Aumenta Node.js memory: Ya está configurado `NODE_OPTIONS='--max-old-space-size=4096'`
- En Cloudflare Pages Dashboard, no hay forma de aumentar memoria (usa deploy manual si es necesario)

### Bindings no disponibles en runtime
- Verifica que `wrangler.toml` esté en la raíz del proyecto
- Los bindings se leen desde `wrangler.toml` automáticamente en Pages

## Comandos Útiles

```bash
# Build local
npm run build

# Deploy manual
npm run deploy

# Ver logs de producción
wrangler pages deployment tail

# Listar deploys
wrangler pages deployment list --project-name=netlabel-web

# Rollback a un deploy anterior
wrangler pages deployment rollback [deployment-id]
```

## URLs del Proyecto

- **Preview (branch)**: `https://[branch].[project].pages.dev`
- **Production (main)**: `https://[project].pages.dev`
- **Custom domain**: Configurable en Settings → Custom domains

## Resumen

**Para fix inmediato:**
1. Ve al Dashboard de Cloudflare Pages
2. Settings → Builds & deployments
3. Build command: `npm run build` (elimina `&& npx wrangler versions upload`)
4. Build output: `dist`
5. Guarda y haz redeploy

**Para deploys futuros:**
- Push a Git → Deploy automático
- O usa `npm run deploy` para deploy manual
