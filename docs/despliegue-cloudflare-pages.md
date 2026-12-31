# Guía de Despliegue a Cloudflare Pages

Esta guía cubre dos métodos para desplegar tu netlabel en Cloudflare Pages: deploy directo con Wrangler CLI y deploy automático con Git.

## Tabla de Contenidos

- [Requisitos Previos](#requisitos-previos)
- [Opción 1: Deploy Directo con Wrangler](#opción-1-deploy-directo-con-wrangler)
- [Opción 2: Deploy con Git (CI/CD Automático)](#opción-2-deploy-con-git-cicd-automático)
- [Configuración Post-Deploy](#configuración-post-deploy)
- [Migración de Base de Datos](#migración-de-base-de-datos)
- [Dominios Personalizados](#dominios-personalizados)
- [Troubleshooting](#troubleshooting)

---

## Requisitos Previos

### 1. Cuenta de Cloudflare

- Crea una cuenta en [Cloudflare](https://dash.cloudflare.com/sign-up)
- Verifica tu email

### 2. Wrangler CLI

```bash
# Instalar globalmente (si no está instalado)
npm install -g wrangler

# O usar la versión local del proyecto
npx wrangler --version
```

### 3. Autenticación

```bash
# Autenticarse con Cloudflare
npx wrangler login

# Esto abrirá tu navegador para autorizar
```

### 4. Crear recursos en Cloudflare (si no existen)

#### Crear base de datos D1

```bash
# Ver bases de datos existentes
npx wrangler d1 list

# Crear nueva (si no existe)
npx wrangler d1 create netlabel-db

# Copiar el database_id que aparece en la salida
# Actualizar wrangler.toml con el ID correcto
```

#### Crear bucket R2

```bash
# Ver buckets existentes
npx wrangler r2 bucket list

# Crear nuevo (si no existe)
npx wrangler r2 bucket create netlabel-media
```

---

## Opción 1: Deploy Directo con Wrangler

Esta opción es ideal para deploys rápidos y control total desde la terminal.

### Paso 1: Verificar configuración

Revisa `wrangler.toml`:

```toml
name = "netlabel"
compatibility_date = "2024-09-23"
compatibility_flags = ["nodejs_compat"]

pages_build_output_dir = "dist"

[[d1_databases]]
binding = "netlabel_db"
database_name = "netlabel-db"
database_id = "TU-DATABASE-ID-AQUI"  # ← Verifica este ID

[[r2_buckets]]
binding = "BUCKET"
bucket_name = "netlabel-media"
remote = true

[vars]
ENVIRONMENT = "production"
USE_DIRECT_R2_URLS = "false"
```

### Paso 2: Build del proyecto

```bash
# Limpiar builds anteriores
rm -rf dist/

# Build de producción
npm run build

# Verificar que dist/ se creó correctamente
ls -la dist/
```

### Paso 3: Deploy a Pages

```bash
# Primer deploy (crea el proyecto)
npx wrangler pages deploy dist --project-name=netlabel

# La salida mostrará:
# ✨ Deployment complete!
# 🌎 https://netlabel.pages.dev
```

### Paso 4: Configurar bindings

Después del primer deploy, necesitas vincular D1 y R2:

```bash
# Ver proyectos existentes
npx wrangler pages project list

# Configurar D1 binding
npx wrangler pages deployment create netlabel --branch=main

# Ir al dashboard para configurar bindings manualmente
```

**En Cloudflare Dashboard:**

1. Ve a **Workers & Pages** → Tu proyecto (`netlabel`)
2. **Settings** → **Functions**
3. **D1 database bindings**:
   - Variable name: `netlabel_db`
   - D1 database: Selecciona `netlabel-db`
4. **R2 bucket bindings**:
   - Variable name: `BUCKET`
   - R2 bucket: Selecciona `netlabel-media`
5. **Save**

### Paso 5: Re-deploy después de configurar bindings

```bash
# Deploy nuevamente para aplicar configuración
npx wrangler pages deploy dist --project-name=netlabel
```

### Paso 6: Verificar deployment

```bash
# Ver deployments recientes
npx wrangler pages deployment list --project-name=netlabel

# Ver logs en tiempo real
npx wrangler pages deployment tail --project-name=netlabel
```

### Deploys subsecuentes

Para actualizar la aplicación:

```bash
# 1. Build
npm run build

# 2. Deploy
npx wrangler pages deploy dist --project-name=netlabel

# Deploy a rama específica (staging)
npx wrangler pages deploy dist --project-name=netlabel --branch=staging
```

---

## Opción 2: Deploy con Git (CI/CD Automático)

Esta opción configura deploys automáticos cada vez que haces push a Git.

### Paso 1: Preparar repositorio Git

```bash
# Si no tienes Git inicializado
git init

# Crear .gitignore (ya debería existir)
cat > .gitignore << 'EOF'
node_modules/
dist/
.env
.wrangler/
.astro/
.DS_Store
EOF

# Commit inicial
git add .
git commit -m "Initial commit before Cloudflare Pages deployment"
```

### Paso 2: Subir a GitHub/GitLab

#### Opción A: GitHub

```bash
# Crear repo en GitHub primero (https://github.com/new)

# Agregar remote
git remote add origin https://github.com/TU-USUARIO/netlabel.git

# Push
git branch -M main
git push -u origin main
```

#### Opción B: GitLab

```bash
# Crear repo en GitLab primero

# Agregar remote
git remote add origin https://gitlab.com/TU-USUARIO/netlabel.git

# Push
git branch -M main
git push -u origin main
```

### Paso 3: Conectar Cloudflare Pages con Git

1. Ve a [Cloudflare Dashboard](https://dash.cloudflare.com)
2. **Workers & Pages** → **Create application**
3. **Pages** → **Connect to Git**
4. **Autorizar** acceso a GitHub/GitLab
5. **Selecciona tu repositorio** (`netlabel`)

### Paso 4: Configurar Build Settings

En la pantalla de configuración:

**Build configuration:**
```
Production branch: main
Build command: npm run build
Build output directory: dist
Root directory (optional): /
```

**Environment variables (Production):**
```
ENVIRONMENT = production
USE_DIRECT_R2_URLS = false
NODE_VERSION = 18
```

**Build system:**
- Framework preset: `Astro`
- Node.js version: `18` (o superior)

### Paso 5: Configurar Bindings

**IMPORTANTE**: Cloudflare Pages con Git NO puede auto-configurar D1 y R2 desde wrangler.toml. Debes configurarlos manualmente:

1. **Después del primer deploy**, ve a tu proyecto en Pages
2. **Settings** → **Functions**
3. **Add binding** para cada uno:

**D1 Database Binding:**
- Variable name: `netlabel_db`
- D1 database: `netlabel-db`

**R2 Bucket Binding:**
- Variable name: `BUCKET`
- R2 bucket: `netlabel-media`

4. **Deploy Production**

### Paso 6: Configurar Preview Deployments (opcional)

Para ramas de staging/development:

1. **Settings** → **Builds & deployments**
2. **Preview deployments**: Enable
3. Cada push a una rama creará un preview único:
   - `feature-xyz` → `https://abc123.netlabel.pages.dev`

**Variables de entorno para Preview:**

Settings → Environment variables → Preview:
```
ENVIRONMENT = preview
USE_DIRECT_R2_URLS = false
```

### Paso 7: Workflow de desarrollo

```bash
# Desarrollo local
npm run dev

# Crear feature branch
git checkout -b feature/nueva-funcionalidad

# Hacer cambios y commit
git add .
git commit -m "Add: nueva funcionalidad"

# Push (esto dispara preview deploy automático)
git push origin feature/nueva-funcionalidad

# Merge a main (esto dispara production deploy)
git checkout main
git merge feature/nueva-funcionalidad
git push origin main
```

### Configurar GitHub Actions (opcional, avanzado)

Crear `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Cloudflare Pages

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      deployments: write
    name: Deploy to Cloudflare Pages
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: '18'
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Build
        run: npm run build

      - name: Deploy to Cloudflare Pages
        uses: cloudflare/pages-action@v1
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          projectName: netlabel
          directory: dist
          gitHubToken: ${{ secrets.GITHUB_TOKEN }}
```

**Configurar secrets en GitHub:**

1. Genera API Token en Cloudflare: Account → API Tokens → Create Token
   - Template: "Edit Cloudflare Workers"
2. En GitHub: Settings → Secrets → Actions → New repository secret:
   - `CLOUDFLARE_API_TOKEN`: tu token
   - `CLOUDFLARE_ACCOUNT_ID`: tu account ID (en Cloudflare dashboard)

---

## Configuración Post-Deploy

### Variables de Entorno

En **Settings** → **Environment variables**:

**Production:**
```
ENVIRONMENT = production
USE_DIRECT_R2_URLS = false
NODE_VERSION = 18
```

**Preview (opcional):**
```
ENVIRONMENT = staging
USE_DIRECT_R2_URLS = false
```

### Headers de Seguridad (recomendado)

Crear `public/_headers`:

```
/*
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()

/api/*
  Cache-Control: no-store, no-cache, must-revalidate

/_astro/*
  Cache-Control: public, max-age=31536000, immutable
```

### Redirects (opcional)

Crear `public/_redirects`:

```
# Redirect www to apex
https://www.tudominio.com/* https://tudominio.com/:splat 301

# SPA fallback (ya manejado por Astro SSR, pero por si acaso)
/* /index.html 200
```

---

## Migración de Base de Datos

> **Antes de desplegar una versión con atribución del catálogo**, aplica la migración
> `0010_add_catalog_attribution.sql` (añade `catalog_attribution` y `catalog_attribution_url` a
> `site_settings`). Sin ella, las páginas que leen `site_settings` fallarán. Comprueba las pendientes
> con `npm run db:migrations:list` y aplícalas con `npm run db:migrate:prod`
> (equivale a `npx wrangler d1 migrations apply netlabel-db --remote`).

### Paso 1: Crear tablas en producción

```bash
# Aplicar migraciones
npm run db:migrate:prod

# Verificar
npx wrangler d1 execute netlabel-db --command "SELECT name FROM sqlite_master WHERE type='table';"
```

### Paso 2: Crear usuario admin

Tienes dos opciones:

#### Opción A: Usando el endpoint API

El endpoint está desactivado (404) hasta que se define el secreto `ADMIN_INIT_TOKEN`:

```bash
npx wrangler pages secret put ADMIN_INIT_TOKEN --project-name=<tu-proyecto>
```

Luego, con la misma cadena:

```bash
curl -X POST https://tu-app.pages.dev/api/admin/init \
  -H "X-Admin-Init-Token: $ADMIN_INIT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"email":"tu-correo@ejemplo.org","password":"una-clave-larga-y-unica"}'
```

- La clave debe tener al menos 12 caracteres. Email y clave también pueden venir de los secretos
  `ADMIN_EMAIL` y `ADMIN_PASSWORD` si el cuerpo va vacío.
- Solo funciona mientras la tabla `users` está vacía; después responde 409.
- Al terminar, borra el secreto: `npx wrangler pages secret delete ADMIN_INIT_TOKEN --project-name=<tu-proyecto>`.

#### Opción B: Insertar manualmente

```bash
# Generar el hash con el mismo formato que usa el login (sal:hash)
node -e "
const crypto = require('crypto');
const password = process.argv[1];
const salt = crypto.randomBytes(16).toString('base64url');
const hash = crypto.scryptSync(password, salt, 64).toString('base64');
console.log(salt + ':' + hash);
" 'TU_CONTRASEÑA_SEGURA'

# Copiar el hash generado y ejecutar:
npx wrangler d1 execute netlabel-db --remote --command "
INSERT INTO users (email, password_hash, role)
VALUES ('admin@tudominio.com', 'HASH_AQUI', 'admin');
"
```

### Paso 3: Migrar datos desde local (opcional)

Si tienes datos en local que quieres migrar:

```bash
# 1. Exportar desde local
npx wrangler d1 execute netlabel-db --local --command "
SELECT * FROM releases;
" > local-releases.sql

# 2. Adaptar SQL para importación
# (editar manualmente si es necesario)

# 3. Importar a producción
npx wrangler d1 execute netlabel-db --file=local-releases.sql
```

### Paso 4: Migrar archivos R2

```bash
# Listar archivos locales (si usaste R2 local)
npx wrangler r2 object list netlabel-media --local

# Subir archivos individuales
npx wrangler r2 object put netlabel-media/covers/album.jpg --file=./local-file.jpg

# Para muchos archivos, usar script:
for file in local-media/*; do
  npx wrangler r2 object put netlabel-media/$(basename $file) --file=$file
done
```

---

### Miniaturas de portadas (migración 0011)

Tras desplegar el código que usa `cover_thumb_url` / `cover_medium_url`, aplica la migración y genera
las miniaturas (necesita `wrangler login`; el script usa `sharp` desde `devDependencies`):

```bash
npm run db:migrate:prod
npm run thumbs:generate -- --remote --dry-run   # revisar qué se procesará
npm run thumbs:generate -- --remote
```

Es idempotente: solo procesa portadas sin miniaturas (`--force` regenera todas, `--limit N` acota).
Repítelo después de importar lanzamientos nuevos; hasta entonces el sitio usa la miniatura de
archive.org como respaldo. Detalle en [architecture.md](architecture.md#imágenes-de-portada).

## Dominios Personalizados

### Paso 1: Agregar dominio

1. **Workers & Pages** → Tu proyecto → **Custom domains**
2. **Set up a custom domain**
3. Ingresa tu dominio: `tudominio.com`

### Paso 2: Configurar DNS

Cloudflare te mostrará los registros DNS necesarios:

**Si el dominio YA está en Cloudflare:**
- Se configura automáticamente

**Si el dominio está en otro proveedor:**
1. Agrega registro CNAME:
   ```
   tudominio.com → netlabel.pages.dev
   ```
2. O cambia los nameservers a Cloudflare (recomendado)

### Paso 3: SSL/TLS

1. **SSL/TLS** → **Overview**
2. Encryption mode: **Full (strict)**
3. Espera ~5 minutos para que se emita el certificado

### Paso 4: Actualizar configuración

En `wrangler.toml` (solo documentación):

```toml
[vars]
SITE_URL = "https://tudominio.com"
```

En Settings → Environment variables:
```
SITE_URL = https://tudominio.com
```

---

## Troubleshooting

### Error: "Database binding not found"

**Problema**: D1 no está vinculado correctamente.

**Solución**:
```bash
# Verificar bindings
npx wrangler pages deployment list --project-name=netlabel

# Configurar en Dashboard: Settings → Functions → D1 database bindings
```

### Error: "R2 bucket not found"

**Problema**: R2 no está vinculado o el nombre no coincide.

**Solución**:
1. Verifica que el bucket existe: `npx wrangler r2 bucket list`
2. Configura binding en Dashboard: Settings → Functions → R2 bucket bindings
3. Variable name DEBE ser exactamente `BUCKET`

### Error: Build falla con "Out of memory"

**Problema**: Build requiere más memoria.

**Solución**:
1. En GitHub Actions, aumenta memoria:
   ```yaml
   - name: Build
     run: NODE_OPTIONS='--max-old-space-size=4096' npm run build
   ```
2. En Cloudflare Dashboard: Settings → Environment variables:
   ```
   NODE_OPTIONS = --max-old-space-size=4096
   ```

### Error: "Cannot find module" en producción

**Problema**: Dependencia no instalada o configuración incorrecta.

**Solución**:
1. Verifica que todas las dependencias estén en `dependencies` (NO `devDependencies`)
2. Rebuild: `rm -rf node_modules && npm install`

### Logs y Debugging

```bash
# Ver logs en tiempo real
npx wrangler pages deployment tail --project-name=netlabel

# Ver deployment específico
npx wrangler pages deployment list --project-name=netlabel
npx wrangler pages deployment tail --project-name=netlabel --deployment-id=DEPLOYMENT-ID

# Ver logs desde Dashboard
# Workers & Pages → netlabel → Logs → Real-time logs
```

### Rollback a versión anterior

En Dashboard:
1. **Workers & Pages** → netlabel → **Deployments**
2. Encuentra el deployment anterior
3. **...** → **Rollback to this deployment**

O con CLI:
```bash
# Listar deployments
npx wrangler pages deployment list --project-name=netlabel

# Re-deploy versión anterior
npx wrangler pages deployment create --project-name=netlabel --branch=main --commit-hash=PREVIOUS-HASH
```

---

## Checklist de Despliegue

### Pre-Deploy
- [ ] Build funciona localmente: `npm run build`
- [ ] Tests pasan (si los hay): `npm test`
- [ ] Credenciales admin documentadas
- [ ] Variables de entorno identificadas
- [ ] Archivos R2 respaldados (si hay datos)

### Deploy
- [ ] Proyecto creado en Cloudflare Pages
- [ ] D1 database binding configurado
- [ ] R2 bucket binding configurado
- [ ] Variables de entorno configuradas
- [ ] Build exitoso

### Post-Deploy
- [ ] Migraciones aplicadas: `npm run db:migrate:prod`
- [ ] Usuario admin creado
- [ ] Sitio accesible: `https://TU-PROYECTO.pages.dev`
- [ ] Login funciona
- [ ] Upload de archivos funciona (R2)
- [ ] Dominio personalizado configurado (opcional)
- [ ] SSL activo

### Monitoreo
- [ ] Configurar alertas en Cloudflare
- [ ] Revisar Analytics: Workers & Pages → netlabel → Analytics
- [ ] Configurar uptime monitoring (opcional)

---

## Recursos Adicionales

### Documentación Oficial
- [Cloudflare Pages Docs](https://developers.cloudflare.com/pages/)
- [D1 Database](https://developers.cloudflare.com/d1/)
- [R2 Storage](https://developers.cloudflare.com/r2/)
- [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/)

### Comandos Útiles

```bash
# Ver info del proyecto
npx wrangler pages project list

# Ver deployments
npx wrangler pages deployment list --project-name=netlabel

# Ver logs
npx wrangler pages deployment tail --project-name=netlabel

# D1 commands
npx wrangler d1 list
npx wrangler d1 execute netlabel-db --command "SELECT * FROM users;"
npx wrangler d1 migrations list netlabel-db

# R2 commands
npx wrangler r2 bucket list
npx wrangler r2 object list netlabel-media
npx wrangler r2 object get netlabel-media/file.jpg
```

### Límites de Cloudflare (Free Plan)

- **Pages**: 500 builds/mes, bandwidth ilimitado
- **D1**: 5GB storage, 5M reads/día, 100K writes/día
- **R2**: 10GB storage, 10M Class A ops/mes, 10M Class B ops/mes
- **Workers**: 100K requests/día

Para proyectos más grandes, considera el plan Pro ($20/mes).

---

## Conclusión

**Para desarrollo rápido:** Usa **Opción 1 (Wrangler CLI)**
**Para proyectos en equipo:** Usa **Opción 2 (Git CI/CD)**

Ambos métodos son válidos y puedes cambiar entre ellos en cualquier momento. El proyecto seguirá funcionando igual.

¿Preguntas? Revisa la sección de [Troubleshooting](#troubleshooting) o consulta los [logs](#logs-y-debugging).


## Variables y secretos de Pages (demo pública)

Configúralos en Pages, Settings, Variables and Secrets (entorno Production), antes de desplegar.
Los secretos con `wrangler pages secret put <NOMBRE> --project-name <proyecto>`.

| Variable | Tipo | Valor recomendado para la demo | Efecto |
|---|---|---|---|
| `ENVIRONMENT` | variable | `production` | Modo producción |
| `DEMO_MODE` | variable | `true` | Aviso de demo (catálogo de ejemplo con música CC) y `X-Robots-Tag: noindex`; definida en `wrangler.toml` `[vars]` |
| `ALLOW_ARTIST_REGISTRATION` | variable | no definir (o `false`) | Solo `"true"` habilita el registro de artistas; si no, 404 |
| `ADMIN_INIT_TOKEN` | secreto | `openssl rand -hex 32`; bórralo tras crear el admin | Sin él, `/api/admin/init` responde 404 |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | secreto (opcional) | clave de 12+ caracteres | Alternativa al cuerpo JSON de init; bórralos después |
| `R2_PUBLIC_URL` | variable | solo si usas `USE_DIRECT_R2_URLS` o las migraciones de URLs | Dominio público del bucket |
| `USE_DIRECT_R2_URLS` | variable | `false` | Servir por `/api/files` |
| `REMOTE_ASSET_HOSTS` | variable (opcional) | vacío | Hosts extra para proxy de imágenes y audio de respaldo |

Notas de seguridad:

- Las respuestas SSR (páginas y API) reciben CSP, `X-Frame-Options`, `Referrer-Policy`, `nosniff` y
  HSTS desde `src/middleware.ts`. `public/_headers` solo cubre los archivos estáticos (Pages no
  aplica `_headers` a las Functions).
- El binding KV `SESSION` se usa para limitar intentos de login y registro; sin él, el límite no actúa.
- Crea el primer admin con la demo recién desplegada, cambia la clave por una larga y única y borra
  `ADMIN_INIT_TOKEN`.
