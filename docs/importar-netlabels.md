# Guía de Importación de Netlabels

Sistema genérico para importar datos de netlabels desde archive.org u otras fuentes.

## Interfaz de Admin (Recomendado)

La forma más fácil de importar netlabels es a través del dashboard de admin:

1. **Ir a la sección de importación:**
   - Login como admin: https://tu-sitio.pages.dev/login
   - Dashboard → "Import Netlabel Data"
   - O directo: https://tu-sitio.pages.dev/admin/import

2. **Opción rápida - Pueblo Nuevo:**
   - Clic en "Importar Pueblo Nuevo"
   - Espera a que termine
   - Ve los resultados

3. **Importación personalizada:**
   - Selecciona tu archivo JSON
   - Revisa la vista previa (releases, tracks, artistas)
   - Confirma la importación
   - Ve los resultados detallados

**Ventajas:**
- ✅ No necesitas línea de comandos
- ✅ Vista previa antes de importar
- ✅ Validación de formato en tiempo real
- ✅ Reporte detallado de resultados
- ✅ Manejo de errores visual

## Formato de Datos

Todos los netlabels deben seguir este formato JSON:

```json
{
  "totalItems": 123,
  "totalAudioFiles": 456,
  "items": [
    {
      "identifier": "netlabel-release-001",
      "title": "Album Title [cat001]",
      "creator": "Artist Name",
      "date": "2024-01-15T00:00:00Z",
      "description": "<p>HTML description</p>",
      "coverUrl": "https://archive.org/...",
      "coverFileUrl": "https://archive.org/download/.../cover.jpg",
      "genre": "Electronic",
      "licenseUrl": "https://creativecommons.org/licenses/by-nc-sa/4.0/"
    }
  ],
  "audioFiles": [
    {
      "identifier": "netlabel-release-001",
      "filename": "01-track.mp3",
      "title": "Track Title",
      "track": "1",
      "downloadUrl": "https://archive.org/download/.../01-track.mp3",
      "length": "245.5",
      "format": "VBR MP3",
      "size": 5242880
    }
  ]
}
```

## Métodos de Importación

### 1. Importar Pueblo Nuevo (Bundled)

Datos de Pueblo Nuevo incluidos en el código:

```bash
# Local
curl -X POST http://localhost:8788/api/admin/import/pueblo-nuevo

# Producción
curl -X POST https://tu-sitio.pages.dev/api/admin/import/pueblo-nuevo
```

### 2. Importar Netlabel Genérico

Para cualquier netlabel con datos en el formato JSON:

```bash
# Con script
./scripts/import-netlabel.sh https://tu-sitio.pages.dev docs/mi_netlabel.json

# Manual con curl
curl -X POST https://tu-sitio.pages.dev/api/admin/import/netlabel \
  -H "Content-Type: application/json" \
  -d @docs/mi_netlabel.json
```

## Generación de JSON desde archive.org

### Opción 1: Script Python (Recomendado)

```python
import requests
import json

NETLABEL_COLLECTION = "pueblo-nuevo-netlabel"  # Cambiar según netlabel

def scrape_netlabel(collection_id):
    # 1. Get collection items
    url = f"https://archive.org/advancedsearch.php"
    params = {
        "q": f"collection:{collection_id}",
        "fl[]": ["identifier", "title", "creator", "date", "description"],
        "rows": 10000,
        "output": "json"
    }

    response = requests.get(url, params=params)
    items = response.json()["response"]["docs"]

    # 2. Get audio files for each item
    all_audio = []
    for item in items:
        metadata_url = f"https://archive.org/metadata/{item['identifier']}"
        metadata = requests.get(metadata_url).json()

        for file in metadata.get("files", []):
            if file.get("format") in ["VBR MP3", "MP3"]:
                all_audio.append({
                    "identifier": item["identifier"],
                    "filename": file["name"],
                    "title": file.get("title", file["name"]),
                    "track": file.get("track", "1"),
                    "downloadUrl": f"https://archive.org/download/{item['identifier']}/{file['name']}",
                    "length": file.get("length", "0"),
                    "format": file.get("format", "MP3"),
                    "size": file.get("size", 0)
                })

    # 3. Create output JSON
    output = {
        "totalItems": len(items),
        "totalAudioFiles": len(all_audio),
        "items": items,
        "audioFiles": all_audio
    }

    with open(f"{collection_id}_full.json", "w") as f:
        json.dump(output, f, indent=2)

# Usar
scrape_netlabel("pueblo-nuevo-netlabel")
```

### Opción 2: Manual con API de archive.org

1. **Buscar la colección:**
```bash
curl "https://archive.org/advancedsearch.php?q=collection:tu-netlabel&output=json&rows=1000" > items.json
```

2. **Para cada item, obtener metadata:**
```bash
curl "https://archive.org/metadata/item-identifier" > item-metadata.json
```

3. **Combinar en el formato requerido** (ver formato arriba)

## Estructura del Proyecto

```
src/
├── lib/
│   └── import-netlabel.ts       # Lógica genérica de importación
├── pages/api/admin/import/
│   ├── netlabel.ts              # Endpoint genérico (POST JSON)
│   └── pueblo-nuevo.ts          # Endpoint específico (bundled data)
scripts/
└── import-netlabel.sh           # Script bash para importar
docs/
└── (otros JSON generados)       # Salida de scripts/scrape-netlabel.py
src/data/
└── pueblo-nuevo-muestra.json    # Muestra de 3 lanzamientos (archive.org, CC)
```

## Workflow Recomendado

### Para nuevos netlabels:

1. **Generar JSON desde archive.org:**
```bash
python scripts/scrape-netlabel.py mi-netlabel-collection
# Genera: docs/mi-netlabel-collection_full.json
```

2. **Validar formato:**
```bash
jq empty docs/mi-netlabel-collection_full.json
```

3. **Importar a producción:**
```bash
./scripts/import-netlabel.sh https://tu-sitio.pages.dev docs/mi-netlabel-collection_full.json
```

### Para Pueblo Nuevo (ya bundled):

```bash
curl -X POST https://tu-sitio.pages.dev/api/admin/import/pueblo-nuevo
```

## Notas Importantes

### Catalog Numbers
El sistema extrae el catalog number del título:
- `"Album Title [pn249]"` → catalog: `pn249`
- Si no hay `[xxx]`, usa el `identifier` de archive.org

### Covers
- `coverFileUrl` es la URL directa al archivo de imagen
- Se guarda en la base de datos para servir vía `/api/files/...`

### Audio Files
- Se crean con `fallbackUrl` apuntando a archive.org
- `fileKeyR2` se deja NULL (migrar después con `/api/admin/migrate-to-r2`)

### Artists
- Se crean automáticamente desde el campo `creator`
- Se usa slugify para generar el slug único

### Releases
- Type por defecto: `album` (ajustar manualmente si es EP/single)
- Status por defecto: `published`
- Description: se limpia de HTML tags

## Troubleshooting

### "Invalid data format"
Verifica que el JSON tenga los campos requeridos:
```bash
jq '.items[0] | keys' mi-netlabel.json
# Debe incluir: identifier, title, creator, date, etc.
```

### "Duplicate catalog number"
Ya existe un release con ese catalog number. Opciones:
- Cambiar el catalog number en el JSON
- Borrar el release existente
- El import lo saltará automáticamente

### Import muy lento
Para netlabels grandes (>100 releases), considera:
- Dividir el JSON en lotes más pequeños
- Importar en múltiples requests
- Usar el endpoint de producción directamente (más rápido)

## API Endpoints

### GET /api/admin/import/netlabel
Retorna el formato esperado de datos

### POST /api/admin/import/netlabel
Importa datos genéricos (JSON en body)

### GET /api/admin/import/pueblo-nuevo
Preview de datos de Pueblo Nuevo

### POST /api/admin/import/pueblo-nuevo
Importa Pueblo Nuevo (bundled)

## Ejemplo Completo

```bash
# 1. Tienes un nuevo netlabel "Textone" en archive.org
# Collection: textone-netlabel

# 2. Generar JSON (script Python o manual)
python scripts/scrape-netlabel.py textone-netlabel
# Crea: docs/textone-netlabel_full.json

# 3. Validar
jq '.totalItems, .totalAudioFiles' docs/textone-netlabel_full.json

# 4. Importar a producción
./scripts/import-netlabel.sh https://mi-sitio.pages.dev docs/textone-netlabel_full.json

# 5. Verificar
curl https://mi-sitio.pages.dev/releases
```

## Después de importar: miniaturas de portadas

Las portadas importadas apuntan al JPG original de archive.org (varios MB). Tras importar, genera
las miniaturas WebP propias:

```bash
npm run thumbs:generate -- --remote
```

Ver [architecture.md](architecture.md#imágenes-de-portada).

## Portadas que son contraportadas

Algunos ítems de archive.org traen varios JPEG (`...cover-front.jpg`, `...cover-back.jpg`, `...cover.jpg`) y el
scraper antiguo elegía el primero que encontraba, que podía ser la contraportada.

**Importaciones nuevas.** `scripts/scrape-netlabel.py` (`pick_front_cover`) y el importador
(`resolveFrontCover` en `src/lib/import-netlabel.ts`, lógica común en `src/lib/cover-pick.ts`) ya no eligen
contraportadas. Prioridad: `cover-front`/`cover_adelante`/`front`/`portada` > cualquier `cover` sin `back` >
imagen con el nombre del ítem. Solo JPEG/PNG; se descartan miniaturas (`_thumb`), espectrogramas y nombres con
`back|contra|trasera|rear|reverse`. Si el JSON trae una contraportada, el importador consulta
`https://archive.org/metadata/<id>`; si no hay frontal, el lanzamiento queda sin portada (placeholder).

**Lanzamientos ya importados.** `scripts/fix-back-covers.mjs` revisa los `releases` cuyo `cover_url` contiene `back`:

```bash
node scripts/fix-back-covers.mjs                    # plan contra D1 local (no escribe)
node scripts/fix-back-covers.mjs --remote           # plan contra producción (solo lectura)
node scripts/fix-back-covers.mjs --from-json f.json # plan desde [{id, slug, cover_url}] (no toca D1)
node scripts/fix-back-covers.mjs --remote --apply   # escribe: cover_url nuevo y cover_thumb_url/cover_medium_url = NULL
npm run thumbs:generate -- --remote                 # regenera las miniaturas WebP de los cambiados
```

Por defecto es un ensayo (`--dry-run` implícito). Los que no tienen frontal se dejan como están y se listan con `!`.
