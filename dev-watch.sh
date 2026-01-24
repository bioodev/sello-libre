#!/bin/bash

# Script para desarrollo con auto-rebuild cuando detecta cambios
# Usa inotifywait para detectar cambios en archivos

set -e

echo "🔄 Iniciando desarrollo con auto-rebuild..."

# Limpiar procesos anteriores
echo "🧹 Limpiando procesos anteriores..."
lsof -ti:8788 | xargs kill -9 2>/dev/null || true
pkill -9 -f "wrangler|workerd" 2>/dev/null || true
sleep 1

# Función para hacer build y mostrar resultado
build_project() {
  echo ""
  echo "🔨 Construyendo proyecto..."
  if NODE_OPTIONS="--max-old-space-size=4096" npm run build 2>&1 | grep -v "WARN"; then
    echo "✅ Build completado - $(date '+%H:%M:%S')"
  else
    echo "❌ Error en build - $(date '+%H:%M:%S')"
  fi
}

# Build inicial
build_project

# Iniciar wrangler en background
echo "📡 Iniciando wrangler en http://localhost:8788..."
npm run dev:server &
WRANGLER_PID=$!

# Limpiar al salir
trap "echo '🛑 Deteniendo servidor...'; kill $WRANGLER_PID 2>/dev/null || true; exit" INT TERM

echo ""
echo "👀 Observando cambios en src/ ..."
echo "   Presiona Ctrl+C para detener"
echo ""

# Verificar si inotifywait está instalado
if command -v inotifywait &> /dev/null; then
  echo "📡 Usando inotifywait para detección de cambios"
  # Observar cambios (excluyendo node_modules y dist)
  inotifywait -m -r -e modify,create,delete \
    --exclude '(node_modules|dist|\.git)' \
    src/ public/ astro.config.mjs tailwind.config.js 2>/dev/null | \
    while read -r directory events filename; do
      # Debounce: esperar 1 segundo para evitar múltiples rebuilds
      sleep 1
      build_project
    done
else
  echo "⚠️  inotifywait no detectado. Usando polling mode (menos eficiente)"
  echo "   Para mejor rendimiento, instala: sudo apt-get install inotify-tools"
  echo ""

  # Modo polling: verificar cambios cada 2 segundos
  LAST_HASH=$(find src public astro.config.mjs tailwind.config.js -type f -exec md5sum {} \; 2>/dev/null | md5sum)

  while true; do
    sleep 2
    CURRENT_HASH=$(find src public astro.config.mjs tailwind.config.js -type f -exec md5sum {} \; 2>/dev/null | md5sum)

    if [ "$CURRENT_HASH" != "$LAST_HASH" ]; then
      LAST_HASH=$CURRENT_HASH
      build_project
    fi
  done
fi
