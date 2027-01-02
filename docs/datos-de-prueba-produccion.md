# Cómo Agregar Datos de Prueba en Producción

Tienes **4 opciones** para poblar la base de datos en producción:

## Opción 0: Interfaz de Admin (MÁS FÁCIL)

La forma más simple es usar la interfaz web:

1. **Login:** https://tu-sitio.pages.dev/login
2. **Ir a Import:** Dashboard → "Import Netlabel Data"
3. **Importar Pueblo Nuevo:** Clic en "Importar Pueblo Nuevo"
4. **O subir JSON:** Selecciona tu archivo JSON personalizado

**Ventajas:**
- ✅ Sin comandos
- ✅ Vista previa
- ✅ Validación visual
- ✅ Reporte de resultados

## Opción 1: Seed Básico (Recomendado para Testing)

Datos mínimos: 3 artistas, 3 releases, 7 tracks

```bash
# 1. Crear el primer admin (requiere el secreto ADMIN_INIT_TOKEN, ver installation.md)
curl -X POST https://tu-sitio.pages.dev/api/admin/init \
  -H "X-Admin-Init-Token: $ADMIN_INIT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"email":"tu-correo@ejemplo.org","password":"una-clave-larga-y-unica"}'

# 2. Aplicar seed básico
npm run db:seed:prod
```

**Contenido del seed básico:**
- Artistas ficticios: Marea Baja, Satélites Mudos, Niebla FM
- Lanzamientos ficticios: Orilla, Órbita baja, Frecuencia perdida (publicados, con licencia CC)
- Pistas: 6 de demostración (las claves de R2 no apuntan a archivos reales)
- El seed no crea usuarios: el primer admin se crea con `POST /api/admin/init` (ver [installation.md](installation.md#primer-administrador))

## Opción 2: Muestra de Pueblo Nuevo

Metadatos públicos de archive.org: 3 lanzamientos y 20 pistas con licencia CC BY-NC-SA 4.0 (`src/data/pueblo-nuevo-muestra.json`). Para el catálogo completo, genera el JSON con `scripts/scrape-netlabel.py`.

```bash
# 1. Asegúrate de que el sitio esté desplegado y funcionando

# 2. Importar datos vía API endpoint
curl -X POST https://tu-sitio.pages.dev/api/admin/import/pueblo-nuevo \
  -H "Cookie: netlabel_session=TU_SESSION_TOKEN"
```

**Para obtener el session token:**
1. Inicia sesión en el admin: https://tu-sitio.pages.dev/login
2. Abre DevTools → Application → Cookies
3. Copia el valor de `netlabel_session`

**Alternativa con navegador:**
1. Inicia sesión como admin
2. Ve a: https://tu-sitio.pages.dev/api/admin/import/pueblo-nuevo
3. Ejecuta en consola del navegador:
```javascript
fetch('/api/admin/import/pueblo-nuevo', { method: 'POST' })
  .then(r => r.json())
  .then(console.log)
```

## Opción 3: Migrar Tracks a R2

Si quieres los archivos de audio reales desde archive.org:

```bash
# Esto descarga archivos de archive.org y los sube a R2
curl -X POST https://tu-sitio.pages.dev/api/admin/migrate-to-r2 \
  -H "Cookie: netlabel_session=TU_SESSION_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"limit": 10}'  # Migra los primeros 10 tracks
```

**Parámetros opcionales:**
- `limit`: Número de tracks a migrar (por lote)
- `releaseId`: Migrar solo un release específico
- `trackId`: Migrar solo un track específico

## Comandos Útiles para Producción

```bash
# Ver todas las tablas
npm run db:check:prod

# Ver columnas de releases
npm run db:check:columns

# Listar migraciones aplicadas
npm run db:migrations:list

# Ejecutar comando SQL custom
npx wrangler d1 execute netlabel-db --remote --command="SELECT COUNT(*) FROM releases"

# Ver usuarios
npx wrangler d1 execute netlabel-db --remote --command="SELECT email, role FROM users"

# Ver releases
npx wrangler d1 execute netlabel-db --remote --command="SELECT catalog_number, title FROM releases LIMIT 5"
```

## Limpieza (Reiniciar Base de Datos)

**⚠️ PELIGRO: Esto borra TODOS los datos**

```bash
# Borrar todos los datos (preserva estructura)
npx wrangler d1 execute netlabel-db --remote --command="
DELETE FROM tracks;
DELETE FROM release_artists;
DELETE FROM releases;
DELETE FROM artists;
DELETE FROM sessions;
DELETE FROM users;
DELETE FROM site_settings;
"

# Luego re-aplicar migraciones y seed
npm run db:migrate:prod
npm run db:seed:prod
```

## Verificación Post-Seed

```bash
# Verificar que hay datos
npx wrangler d1 execute netlabel-db --remote --command="
SELECT
  (SELECT COUNT(*) FROM artists) as artists,
  (SELECT COUNT(*) FROM releases) as releases,
  (SELECT COUNT(*) FROM tracks) as tracks,
  (SELECT COUNT(*) FROM users) as users
"
```

## Notas Importantes

1. **Admin User**: Siempre crear primero con `/api/admin/init`
2. **Seed Básico**: Solo datos de estructura, no archivos de audio
3. **Pueblo Nuevo**: Datos completos con metadata, fallback URLs a archive.org
4. **R2 Migration**: Copia archivos de archive.org a tu bucket R2 (requiere espacio y tiempo)

## Troubleshooting

### "Admin user already exists"
Normal, el seed no crea usuarios. Usa `/api/admin/init` una sola vez.

### "Unauthorized" en import
Necesitas estar autenticado. Obtén el session token de las cookies después de login.

### Tracks sin audio
El seed básico solo crea registros en DB. Para audio real:
- Opción A: Usar Pueblo Nuevo (tiene fallback URLs a archive.org)
- Opción B: Migrar a R2 con `/api/admin/migrate-to-r2`
- Opción C: Subir archivos manualmente desde el admin panel

## Recomendación

Para producción inicial:
1. ✅ Crear admin: `POST /api/admin/init`
2. ✅ Importar Pueblo Nuevo: `POST /api/admin/import/pueblo-nuevo`
3. ⚠️ (Opcional) Migrar audio a R2: `POST /api/admin/migrate-to-r2`

El paso 3 es opcional porque Pueblo Nuevo ya tiene fallback URLs a archive.org que funcionan sin R2.
