# Migración a Cloudflare R2

Sistema de migración de archivos de audio desde archive.org a R2 con redundancia automática.

## Concepto de Redundancia

El sistema mantiene **DOS fuentes para cada track**:

1. **R2 (Primaria):** Almacenamiento rápido de Cloudflare
   - Campo: `fileKeyR2`
   - Ventaja: Baja latencia, CDN integrado
   - Ubicación: `tracks/{releaseId}/{trackId}.mp3`

2. **archive.org (Backup):** URL original siempre disponible
   - Campo: `fallbackUrl`
   - Ventaja: Gratis, permanente, no se borra
   - Se mantiene **automáticamente** después de migrar

## Flujo de Streaming

El reproductor intenta las fuentes en orden:

```
1. Intenta R2 (fileKeyR2)
   ↓ Si falla
2. Usa archive.org (fallbackUrl)
   ↓ Siempre funciona
```

**Código del endpoint `/api/stream/[id]`:**
```typescript
// 1. Si tiene R2, servir desde R2
if (track.fileKeyR2) {
  const object = await bucket.get(track.fileKeyR2)
  if (object) return streamFromR2(object)
}

// 2. Fallback a archive.org (SIEMPRE disponible)
if (track.fallbackUrl) {
  return Response.redirect(track.fallbackUrl)
}
```

## Interfaz de Migración

### Acceso
- **URL:** `/admin/migrate`
- **Dashboard:** Botón "Migrate to R2"

### Características
- ✅ **Estado global:** Total, migrados, pendientes, progreso %
- ✅ **Migración por lotes:** 1, 5 o 10 tracks a la vez
- ✅ **Migración completa:** Migra todos los pendientes automáticamente
- ✅ **Filtro por release:** (Opcional, requiere endpoint adicional)
- ✅ **Reporte detallado:** Éxitos, fallos, tamaños de archivo
- ✅ **Progress tracking:** Actualización en tiempo real

### Flujo de Uso

1. **Ver estado:**
   - Total tracks en la base de datos
   - Cuántos ya están en R2
   - Cuántos faltan por migrar
   - Barra de progreso visual

2. **Migrar:**
   - **Por lotes:** Selecciona cantidad (1-10) y ejecuta
   - **Todo:** Clic en "Migrar Todos" (pide confirmación)

3. **Revisar resultados:**
   - Lista de tracks migrados
   - Tamaño de cada archivo
   - Errores si los hay

## API Endpoints

### GET /api/admin/migrate-to-r2
Obtiene el estado actual de migración.

**Respuesta:**
```json
{
  "total": 150,
  "migrated": 45,
  "pending": 105,
  "progress": 30
}
```

### POST /api/admin/migrate-to-r2
Migra tracks de archive.org a R2.

**Body (opcional):**
```json
{
  "limit": 10,        // Número de tracks (max 10)
  "releaseId": 5,     // Solo tracks de este release
  "trackId": 123      // Solo este track específico
}
```

**Respuesta:**
```json
{
  "success": true,
  "migrated": 10,
  "failed": 0,
  "results": [
    {
      "id": 123,
      "title": "Track Name",
      "r2Key": "tracks/5/123.mp3",
      "size": 5242880
    }
  ],
  "message": "Migrated 10 track(s) to R2"
}
```

## Cómo Funciona la Migración

### Proceso por Track

1. **Descargar desde archive.org:**
   ```typescript
   const response = await fetch(track.fallbackUrl)
   const audioData = await response.arrayBuffer()
   ```

2. **Subir a R2:**
   ```typescript
   const r2Key = `tracks/${track.releaseId}/${track.id}.mp3`
   await bucket.put(r2Key, audioData, {
     httpMetadata: { contentType: 'audio/mpeg' }
   })
   ```

3. **Actualizar base de datos:**
   ```typescript
   await db.update(tracks)
     .set({ fileKeyR2: r2Key })  // Solo actualiza R2
     // fallbackUrl NO se toca (se mantiene)
     .where(eq(tracks.id, track.id))
   ```

### Límites y Seguridad

- **Máximo por lote:** 10 tracks
- **Timeout:** 30 segundos por track
- **Requiere autenticación:** Solo admin
- **Idempotente:** Migrar el mismo track múltiples veces es seguro

## Costos de R2

Cloudflare R2 cobra por:

1. **Almacenamiento:** $0.015/GB/mes
2. **Operaciones de escritura:** $4.50/millón
3. **Transferencia saliente:** GRATIS (a diferencia de S3)

**Ejemplo con 100 releases (~1000 tracks, ~5GB):**
- Almacenamiento: ~$0.08/mes
- Migración inicial: ~$0.005 (one-time)
- Streaming: $0 (sin cargo por transferencia)

**Total mensual:** ~$0.08 (casi gratis)

## Estrategias de Migración

### Opción 1: Migración Completa (Recomendado)
Migra todo a R2 de una vez.

**Ventajas:**
- Máxima velocidad para todos los usuarios
- Una sola operación

**Desventajas:**
- Usa más almacenamiento R2
- Migración inicial toma tiempo

**Uso:**
```bash
# En la UI
Admin → Migrate to R2 → "Migrar Todos"
```

### Opción 2: Migración Selectiva
Solo migra releases populares o recientes.

**Ventajas:**
- Ahorra almacenamiento
- Migración rápida

**Desventajas:**
- Algunos tracks seguirán usando archive.org

**Uso:**
```bash
# En la UI
Admin → Migrate to R2 → Filtrar por release → Migrar
```

### Opción 3: Bajo Demanda
No migrar nada, usar solo archive.org.

**Ventajas:**
- Costo cero
- Cero mantenimiento

**Desventajas:**
- Carga más lenta
- Dependencia de archive.org

## Reversión

Si quieres volver a usar solo archive.org:

1. **Eliminar fileKeyR2 de la base de datos:**
```sql
UPDATE tracks SET file_key_r2 = NULL;
```

2. **Opcional: Borrar archivos de R2:**
```bash
# Desde wrangler
wrangler r2 object delete netlabel-media tracks/5/123.mp3
```

El streaming seguirá funcionando porque `fallbackUrl` nunca se borra.

## Troubleshooting

### "Failed to fetch from archive.org"
- Archive.org puede estar lento o temporalmente no disponible
- Re-intentar más tarde
- La URL fallbackUrl puede estar expirada

### "R2 upload failed"
- Verificar binding de R2 en wrangler.toml
- Verificar que el bucket existe: `wrangler r2 bucket list`
- Revisar permisos de la API key

### Tracks migrados no se reproducen
- Verificar que el bucket R2 existe
- Verificar binding `BUCKET` en runtime
- Revisar logs del endpoint `/api/stream/[id]`

### Migración muy lenta
- Normal: cada track se descarga y sube
- Para 1000 tracks: ~10-30 minutos
- Usar migración por lotes para control

## Monitoreo

### Ver tracks en R2
```bash
wrangler r2 object list netlabel-media --prefix=tracks/
```

### Tamaño total en R2
```bash
wrangler r2 bucket info netlabel-media
```

### Verificar migración en DB
```sql
SELECT
  COUNT(*) as total,
  COUNT(file_key_r2) as in_r2,
  COUNT(*) - COUNT(file_key_r2) as pending
FROM tracks;
```

## Best Practices

1. **Migrar después de importar:** Importa datos primero, migra después
2. **Empezar con lotes pequeños:** Prueba con 5-10 tracks
3. **Verificar reproductor:** Reproduce algunos tracks para confirmar
4. **Monitorear costos:** Revisa uso de R2 en el dashboard de Cloudflare
5. **Backup siempre disponible:** archive.org es tu seguro gratis

## Beneficios del Sistema Dual

✅ **Velocidad:** R2 con CDN global de Cloudflare
✅ **Confiabilidad:** Fallback automático a archive.org
✅ **Flexibilidad:** Migra solo lo que necesites
✅ **Costo-efectivo:** archive.org gratis + R2 barato
✅ **Sin vendor lock-in:** Siempre puedes volver a archive.org
