# R2 Storage - Mejores Prácticas

## 🏗️ Arquitectura Recomendada

### ✅ CORRECTO: Servir archivos a través de Workers
```
Usuario → /api/files/image/123.jpg → Worker → R2 → Usuario
```

**Beneficios:**
- Control total de acceso
- Transformación on-the-fly
- Analytics y logging
- URLs estables (independientes del bucket)
- Headers personalizados
- Protección contra hotlinking

### ❌ EVITAR: URLs públicas directas de R2
```
Usuario → https://pub-xxx.r2.dev/image/123.jpg → R2 → Usuario
```

**Problemas:**
- No hay control de acceso
- URLs expuestas y fijas
- No hay analytics
- Difícil de migrar
- Vulnerable a hotlinking

---

## 🔒 Seguridad

### 1. **Validación de archivos**

```typescript
// Validar tipo MIME real, no solo extensión
const allowedTypes = {
  image: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
  audio: ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/flac'],
}

// Validar tamaño
const maxSizes = {
  image: 10 * 1024 * 1024,  // 10MB
  audio: 50 * 1024 * 1024,  // 50MB
}

// Sanitizar nombres de archivo
function sanitizeFilename(filename: string): string {
  return filename
    .replace(/[^a-zA-Z0-9.-]/g, '_')
    .toLowerCase()
}
```

### 2. **Control de acceso**

```typescript
// Implementar verificación de permisos
if (needsAuth && !locals.user) {
  return new Response('Unauthorized', { status: 401 })
}

// Rate limiting (usando KV o Durable Objects)
const rateLimitKey = `ratelimit:${clientIP}`
const requests = await env.KV.get(rateLimitKey)
if (requests > MAX_REQUESTS) {
  return new Response('Too Many Requests', { status: 429 })
}
```

### 3. **Prevención de hotlinking**

```typescript
// Verificar referrer
const referer = request.headers.get('Referer')
const allowedDomains = ['yourdomain.com', 'cdn.yourdomain.com']

if (referer && !allowedDomains.some(d => referer.includes(d))) {
  return new Response('Forbidden', { status: 403 })
}
```

---

## ⚡ Performance

### 1. **Cache agresivo**

```typescript
// Archivos inmutables (con hash en nombre)
headers.set('Cache-Control', 'public, max-age=31536000, immutable')

// Archivos que pueden cambiar
headers.set('Cache-Control', 'public, max-age=604800, must-revalidate')

// ETags para validación
headers.set('ETag', object.httpEtag)
```

### 2. **Compresión**

```typescript
// Servir versiones comprimidas si están disponibles
const acceptEncoding = request.headers.get('Accept-Encoding') || ''

if (acceptEncoding.includes('br')) {
  // Buscar versión Brotli: image.jpg.br
  const compressed = await bucket.get(`${key}.br`)
  if (compressed) {
    headers.set('Content-Encoding', 'br')
    return new Response(compressed.body, { headers })
  }
}
```

### 3. **Range requests para audio/video**

```typescript
// Soportar reproducción por partes
const range = request.headers.get('Range')
if (range) {
  const object = await bucket.get(key, { range })
  headers.set('Accept-Ranges', 'bytes')
  headers.set('Content-Range', `bytes ${start}-${end}/${total}`)
  return new Response(object.body, { status: 206, headers })
}
```

---

## 📁 Gestión de archivos

### 1. **Estrategia de naming consistente**

```typescript
// ✅ BUENO: Organizado, versionado, único
const key = `${type}/${YYYY}/${MM}/${uuid}.${ext}`
// Ejemplo: image/2024/01/550e8400-e29b-41d4-a716-446655440000.jpg

// ❌ MAL: Sin estructura, colisiones posibles
const key = `${filename}`
// Ejemplo: photo.jpg (se sobreescribe fácilmente)
```

### 2. **Metadata útil**

```typescript
await bucket.put(key, data, {
  customMetadata: {
    originalName: file.name,
    uploadedBy: userId,
    uploadedAt: new Date().toISOString(),
    contentHash: sha256(data),
    version: '1',
  },
  httpMetadata: {
    contentType: file.type,
    cacheControl: 'public, max-age=31536000',
  },
})
```

### 3. **Limpieza de archivos huérfanos**

```typescript
// Scheduled Worker (cron) para limpiar archivos no referenciados
export default {
  async scheduled(event, env, ctx) {
    // 1. Listar todos los archivos en R2
    const listed = await env.BUCKET.list()

    // 2. Verificar cada archivo en la base de datos
    for (const object of listed.objects) {
      const referenced = await db
        .select()
        .from(files)
        .where(eq(files.key, object.key))
        .limit(1)

      // 3. Eliminar si no está referenciado y es antiguo
      if (!referenced.length && isOlderThan30Days(object.uploaded)) {
        await env.BUCKET.delete(object.key)
      }
    }
  }
}
```

---

## 🌍 Entornos (Dev/Staging/Prod)

### 1. **Buckets separados**

```toml
# wrangler.toml
[env.development]
[[env.development.r2_buckets]]
binding = "BUCKET"
bucket_name = "netlabel-dev"

[env.staging]
[[env.staging.r2_buckets]]
binding = "BUCKET"
bucket_name = "netlabel-staging"

[env.production]
[[env.production.r2_buckets]]
binding = "BUCKET"
bucket_name = "netlabel-prod"
```

### 2. **Variables de entorno por ambiente**

```bash
# Development
wrangler secret put API_KEY --env development

# Production
wrangler secret put API_KEY --env production
```

---

## 💰 Optimización de costos

### 1. **Minimizar operaciones de clase A**

```typescript
// ❌ MAL: Muchas operaciones de lectura
for (const id of imageIds) {
  const image = await bucket.get(`images/${id}.jpg`)
  // Procesar cada imagen...
}

// ✅ BUENO: Batch operations
const prefix = 'images/'
const listed = await bucket.list({ prefix, limit: 1000 })
// Procesar en lote...
```

### 2. **Cache en Workers KV**

```typescript
// Cache metadata en KV para evitar lecturas de R2
const cached = await env.KV.get(`metadata:${key}`)
if (cached) {
  return JSON.parse(cached)
}

const object = await bucket.head(key)
await env.KV.put(`metadata:${key}`, JSON.stringify(object), {
  expirationTtl: 3600, // 1 hora
})
```

### 3. **CDN caching**

```typescript
// Cloudflare cachea automáticamente con estos headers
headers.set('Cache-Control', 'public, max-age=31536000')
headers.set('CDN-Cache-Control', 'public, max-age=31536000')
```

---

## 🖼️ Transformación de imágenes (Futuro)

### Cloudflare Images (recomendado)

```typescript
// Servir con transformaciones automáticas
// https://imagedelivery.net/{account_hash}/{image_id}/w=800,h=600
```

### Workers + sharp (alternativa)

```typescript
// Redimensionar on-the-fly
import sharp from 'sharp'

const resized = await sharp(imageBuffer)
  .resize(800, 600, { fit: 'cover' })
  .webp({ quality: 80 })
  .toBuffer()
```

---

## 📊 Monitoreo y Analytics

### 1. **Logging de accesos**

```typescript
// Logear accesos a archivos
await env.ANALYTICS.writeDataPoint({
  blobs: [key],
  doubles: [object.size],
  indexes: [request.headers.get('User-Agent')],
})
```

### 2. **Métricas importantes**

- Total de archivos subidos
- Tamaño total del bucket
- Archivos más accedidos
- Bandwidth consumido
- Errores 404 (archivos faltantes)

---

## 🚀 Checklist de implementación

- [ ] Servir archivos a través de `/api/files` (NO URLs directas)
- [ ] Implementar validación de tipos y tamaños
- [ ] Configurar headers de cache apropiados
- [ ] Sanitizar nombres de archivos
- [ ] Agregar metadata a archivos subidos
- [ ] Implementar protección contra hotlinking
- [ ] Separar buckets por entorno (dev/prod)
- [ ] Implementar limpieza de archivos huérfanos
- [ ] Configurar rate limiting
- [ ] Monitorear uso y costos
- [ ] Documentar estrategia de naming
- [ ] Plan de backup y recuperación

---

## 📚 Referencias

- [Cloudflare R2 Docs](https://developers.cloudflare.com/r2/)
- [Workers R2 API](https://developers.cloudflare.com/r2/api/workers/)
- [R2 Pricing](https://developers.cloudflare.com/r2/pricing/)
- [Cloudflare Images](https://developers.cloudflare.com/images/)
