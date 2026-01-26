#!/bin/bash

# Script para importar datos de Pueblo Nuevo a producción
# Uso: ./scripts/import-pueblo-nuevo.sh https://tu-sitio.pages.dev

SITE_URL="${1}"

if [ -z "$SITE_URL" ]; then
  echo "❌ Error: Debes proporcionar la URL del sitio"
  echo ""
  echo "Uso: ./scripts/import-pueblo-nuevo.sh https://tu-sitio.pages.dev"
  echo ""
  echo "Ejemplo:"
  echo "  ./scripts/import-pueblo-nuevo.sh https://netlabel-web.pages.dev"
  exit 1
fi

echo "🔍 Verificando estado del import..."
echo ""

# Verificar que el endpoint esté disponible
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "${SITE_URL}/api/admin/import/pueblo-nuevo")

if [ "$STATUS" != "200" ]; then
  echo "❌ Error: No se puede conectar al sitio (HTTP $STATUS)"
  echo "Verifica que la URL sea correcta y que el sitio esté desplegado"
  exit 1
fi

# Mostrar preview del import
echo "📊 Vista previa de datos a importar:"
curl -s "${SITE_URL}/api/admin/import/pueblo-nuevo" | jq '.'
echo ""

# Pedir confirmación
read -p "¿Continuar con la importación? (y/n) " -n 1 -r
echo ""

if [[ ! $REPLY =~ ^[Yy]$ ]]; then
  echo "❌ Importación cancelada"
  exit 0
fi

echo ""
echo "🚀 Iniciando importación de Pueblo Nuevo..."
echo "⏳ Esto puede tomar varios minutos..."
echo ""

# Hacer el POST
RESPONSE=$(curl -s -X POST "${SITE_URL}/api/admin/import/pueblo-nuevo")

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
  echo "🎉 El sitio ahora tiene datos de Pueblo Nuevo"
  echo "🌐 Visita: ${SITE_URL}"
else
  echo "❌ Error en la importación:"
  echo "$RESPONSE" | jq '.'
  exit 1
fi
