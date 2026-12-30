#!/bin/bash

# Script genérico para importar netlabels a producción
# Uso: ./scripts/import-netlabel.sh https://tu-sitio.pages.dev /path/to/netlabel.json

SITE_URL="${1}"
JSON_FILE="${2}"

if [ -z "$SITE_URL" ] || [ -z "$JSON_FILE" ]; then
  echo "❌ Error: Debes proporcionar la URL del sitio y el archivo JSON"
  echo ""
  echo "Uso: ./scripts/import-netlabel.sh <SITE_URL> <JSON_FILE>"
  echo ""
  echo "Ejemplo:"
  echo "  ./scripts/import-netlabel.sh https://netlabel-web.pages.dev src/data/pueblo-nuevo-muestra.json"
  echo "  ./scripts/import-netlabel.sh https://netlabel-web.pages.dev docs/another_netlabel.json"
  exit 1
fi

if [ ! -f "$JSON_FILE" ]; then
  echo "❌ Error: El archivo $JSON_FILE no existe"
  exit 1
fi

echo "🔍 Verificando formato del JSON..."
echo ""

# Validar que el JSON sea válido
if ! jq empty "$JSON_FILE" 2>/dev/null; then
  echo "❌ Error: El archivo no es un JSON válido"
  exit 1
fi

# Mostrar resumen del archivo
TOTAL_ITEMS=$(jq -r '.totalItems // 0' "$JSON_FILE")
TOTAL_AUDIO=$(jq -r '.totalAudioFiles // 0' "$JSON_FILE")

echo "📊 Datos a importar:"
echo "  Releases: $TOTAL_ITEMS"
echo "  Tracks: $TOTAL_AUDIO"
echo ""

# Pedir confirmación
read -p "¿Continuar con la importación? (y/n) " -n 1 -r
echo ""

if [[ ! $REPLY =~ ^[Yy]$ ]]; then
  echo "❌ Importación cancelada"
  exit 0
fi

echo ""
echo "🚀 Iniciando importación..."
echo "⏳ Esto puede tomar varios minutos..."
echo ""

# Hacer el POST con el JSON
RESPONSE=$(curl -s -X POST "${SITE_URL}/api/admin/import/netlabel" \
  -H "Content-Type: application/json" \
  -d @"$JSON_FILE")

# Verificar si fue exitoso
SUCCESS=$(echo "$RESPONSE" | jq -r '.success')

if [ "$SUCCESS" = "true" ]; then
  echo "✅ Importación completada!"
  echo ""
  echo "$RESPONSE" | jq '{
    releases_created: .results.releases.created,
    releases_skipped: .results.releases.skipped,
    artists_created: .results.artists.created,
    artists_skipped: .results.artists.skipped,
    tracks_created: .results.tracks.created,
    tracks_skipped: .results.tracks.skipped,
    errors: .results.errors
  }'
  echo ""
  echo "🎉 Los datos han sido importados"
  echo "🌐 Visita: ${SITE_URL}"
else
  echo "❌ Error en la importación:"
  echo "$RESPONSE" | jq '.'
  exit 1
fi
