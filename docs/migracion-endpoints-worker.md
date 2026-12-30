# Migración a Worker Endpoints - Guía de Implementación

## 📋 Resumen de Cambios

Hemos migrado de servir archivos mediante URLs públicas directas de R2 a servirlos a través de endpoints de Workers. Esto proporciona:

- ✅ **Control total** sobre el acceso a archivos
- ✅ **URLs estables** independientes del bucket de almacenamiento
- ✅ **Mejor seguridad** con autenticación y validación
- ✅ **Performance mejorada** con caching optimizado
- ✅ **Preparado para el futuro** (transformación de imágenes, analytics, etc.)

## 🔄 Cambios Realizados

### 1. Nuevo endpoint unificado: `/api/files/[...path]`

Sirve todos los archivos estáticos (imágenes, documentos) desde R2:

```
ANTES: https://pub-xxx.r2.dev/image/123/photo.jpg
AHORA: /api/files/image/123/photo.jpg
```

### 2. Función `uploadToR2` actualizada

```typescript
// ANTES
uploadToR2(bucket, key, file, metadata, {
  publicDomain: 'https://pub-xxx.r2.dev'
})
// Retorna: { key, url: 'https://pub-xxx.r2.dev/...' }

// AHORA
uploadToR2(bucket, key, file, metadata, {
  baseUrl: '/api/files',  // Worker endpoint
  useDirectR2Urls: false  // No URLs directas
})
// Retorna: { key, url: '/api/files/...' }
```

### 3. Variable de configuración

```toml
# wrangler.toml
[vars]
USE_DIRECT_R2_URLS = "false"  # Siempre false en producción
```

## 🚀 Pasos de Migración

### Paso 1: Rebuild del proyecto

```bash
npm run build
```

### Paso 2: Preview de URLs a migrar

**Opción A: Usando el script (recomendado)**

```bash
# Preview (dry run) - muestra qué URLs se migrarán
npx tsx scripts/migrate-urls-to-worker.ts

# O con variables de entorno
export SESSION_COOKIE="netlabel_session=your_session_token"
npx tsx scripts/migrate-urls-to-worker.ts
```

**Opción B: Usando curl directamente**

```bash
# Ver qué URLs se migrarán (sin ejecutar cambios)
curl -X GET http://localhost:8788/api/admin/migrate-urls \
  -H "Cookie: netlabel_session=YOUR_SESSION_COOKIE"
```

Respuesta:
```json
{
  "willMigrate": {
    "artists": 5,
    "releases": 12,
    "siteSettings": 1
  },
  "preview": {
    "artists": [...],
    "releases": [...],
    "siteSettings": [...]
  }
}
```

### Paso 3: Ejecutar migración

**Opción A: Usando el script (recomendado)**

```bash
# Ejecutar migración
export SESSION_COOKIE="netlabel_session=your_session_token"
npx tsx scripts/migrate-urls-to-worker.ts --execute
```

**Opción B: Usando curl directamente**

```bash
# Ejecutar migración de URLs
curl -X POST http://localhost:8788/api/admin/migrate-urls \
  -H "Cookie: netlabel_session=YOUR_SESSION_COOKIE"
```

Respuesta:
```json
{
  "success": true,
  "message": "Migrated 18 URL(s) to worker endpoints",
  "details": {
    "artists": 5,
    "releases": 12,
    "siteSettings": 1,
    "errors": []
  }
}
```

### Paso 4: Verificar

```bash
# Verificar que las URLs funcionan
curl http://localhost:8788/api/files/image/1234/photo.jpg

# Debería retornar la imagen correctamente
```

### Paso 5: Deploy a producción

```bash
# Deploy
npm run build
wrangler pages deploy dist

# Ejecutar migración en producción
curl -X POST https://tu-dominio.com/api/admin/migrate-urls \
  -H "Cookie: netlabel_session=YOUR_PRODUCTION_SESSION"
```

## 🔍 Verificación Post-Migración

### Test 1: Subir nueva imagen

1. Ir a `/admin/artists/new`
2. Subir una imagen
3. Verificar que la URL retornada sea `/api/files/...` (NO `https://pub-xxx.r2.dev/...`)

### Test 2: Visualizar imágenes existentes

1. Ir a `/artists`
2. Verificar que todas las imágenes se cargan correctamente
3. Inspeccionar la red del navegador - las requests deberían ir a `/api/files/...`

### Test 3: Streaming de audio

1. Reproducir un track
2. Verificar que el audio se sirve desde `/api/stream/[id]`

## ⚙️ Configuración Opcional

### Habilitar URLs directas (solo desarrollo)

Si necesitas URLs directas de R2 temporalmente:

```toml
# wrangler.toml
[vars]
USE_DIRECT_R2_URLS = "true"  # ⚠️ Solo para desarrollo
```

```bash
npm run build
npm run dev
```

**IMPORTANTE:** Nunca habilites esto en producción.

## 🛠️ Troubleshooting

### Problema: Imágenes no se cargan

**Síntoma:** 404 en `/api/files/...`

**Solución:**
1. Verificar que el archivo existe en R2:
   ```bash
   npx wrangler r2 object get netlabel-media/image/123/photo.jpg
   ```

2. Verificar que el endpoint está funcionando:
   ```bash
   curl -I http://localhost:8788/api/files/image/123/photo.jpg
   ```

### Problema: Migración falla

**Síntoma:** Error 500 al ejecutar POST `/api/admin/migrate-urls`

**Solución:**
1. Verificar logs del servidor
2. Verificar permisos de admin
3. Ejecutar migración manual via SQL:
   ```sql
   UPDATE artists
   SET imageUrl = REPLACE(imageUrl, 'https://pub-xxx.r2.dev/', '/api/files/')
   WHERE imageUrl LIKE 'https://pub-%';
   ```

### Problema: URLs antiguas siguen apareciendo

**Síntoma:** Algunas URLs todavía apuntan a `pub-xxx.r2.dev`

**Solución:**
1. Limpiar cache del navegador
2. Verificar que la migración se ejecutó:
   ```bash
   curl http://localhost:8788/api/admin/migrate-urls
   ```
3. Rebuild del proyecto:
   ```bash
   npm run build
   ```

### Problema: Necesitas revertir la migración

**Síntoma:** La migración causó problemas y necesitas volver a URLs directas

**Solución:**
1. Preview del rollback:
   ```bash
   curl -X GET http://localhost:8788/api/admin/rollback-urls \
     -H "Cookie: netlabel_session=YOUR_SESSION_COOKIE"
   ```

2. Ejecutar rollback:
   ```bash
   curl -X POST http://localhost:8788/api/admin/rollback-urls \
     -H "Cookie: netlabel_session=YOUR_SESSION_COOKIE"
   ```

   Respuesta:
   ```json
   {
     "success": true,
     "message": "Rolled back 18 URL(s) to R2 public URLs",
     "details": {
       "artists": 5,
       "releases": 12,
       "siteSettings": 1,
       "errors": []
     },
     "warning": "Rollback complete. Consider rebuilding the project."
   }
   ```

3. Rebuild del proyecto:
   ```bash
   npm run build
   ```

   **Nota:** Esto revertirá las URLs a `https://pub-xxx.r2.dev/...` perdiendo los beneficios del worker endpoint.

## 📊 Métricas de Éxito

Después de la migración, deberías ver:

- ✅ 0 requests directas a `pub-xxx.r2.dev`
- ✅ Todas las imágenes servidas desde `/api/files/`
- ✅ Tiempo de carga similar o mejor
- ✅ Headers de cache correctos
- ✅ ETags funcionando

## 🔙 Rollback de Migración

Si algo sale mal, puedes revertir la migración:

### Opción A: Usando el API

```bash
# Preview del rollback
curl -X GET http://localhost:8788/api/admin/rollback-urls \
  -H "Cookie: netlabel_session=YOUR_SESSION_COOKIE"

# Ejecutar rollback
curl -X POST http://localhost:8788/api/admin/rollback-urls \
  -H "Cookie: netlabel_session=YOUR_SESSION_COOKIE"
```

### Opción B: Manual (SQL)

```sql
-- Revertir artistas
UPDATE artists
SET imageUrl = REPLACE(imageUrl, '/api/files/', 'https://pub-xxx.r2.dev/')
WHERE imageUrl LIKE '/api/files/%';

-- Revertir releases
UPDATE releases
SET coverUrl = REPLACE(coverUrl, '/api/files/', 'https://pub-xxx.r2.dev/')
WHERE coverUrl LIKE '/api/files/%';

-- Revertir site settings
UPDATE siteSettings
SET logoUrl = REPLACE(logoUrl, '/api/files/', 'https://pub-xxx.r2.dev/')
WHERE logoUrl LIKE '/api/files/%';

UPDATE siteSettings
SET faviconUrl = REPLACE(faviconUrl, '/api/files/', 'https://pub-xxx.r2.dev/')
WHERE faviconUrl LIKE '/api/files/%';
```

**Después del rollback:**
```bash
npm run build
```

---

## 🔜 Próximos Pasos (Opcional)

### 1. Implementar transformación de imágenes

```typescript
// /api/files/[...path].ts
// Agregar parámetros de query: ?w=800&h=600&fit=cover
```

### 2. Agregar analytics

```typescript
// Trackear accesos a archivos
await env.ANALYTICS.writeDataPoint({
  blobs: [key],
  indexes: [userAgent, referer],
})
```

### 3. Implementar rate limiting

```typescript
// Prevenir abuso
const requests = await env.KV.get(`ratelimit:${ip}`)
if (requests > 100) {
  return new Response('Too Many Requests', { status: 429 })
}
```

### 4. Dominio personalizado

```bash
# Configurar dominio personalizado para archivos
# https://cdn.tudominio.com/image/123/photo.jpg
```

## 📚 Referencias

- `docs/r2-buenas-practicas.md` - Guía completa de mejores prácticas
- `src/pages/api/files/[...path].ts` - Endpoint de archivos
- `src/lib/r2.ts` - Utilidades de R2
