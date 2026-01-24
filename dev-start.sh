#!/bin/bash

# Script simple para iniciar servidor de desarrollo de Netlabel
# Usa el comando `npm run dev` que ya está configurado

set -e  # Salir si hay errores

echo "🚀 Iniciando servidor de desarrollo de Netlabel..."

# Ir al directorio del proyecto
cd /home/efm/Documentos/desarrollos/netlabel-ninjatune-clone

# Matar procesos zombie de desarrollo anteriores
echo "🧹 Limpiando procesos anteriores..."

# Matar procesos en puerto 8788
if lsof -ti:8788 > /dev/null 2>&1; then
  echo "  - Puerto 8788 ocupado, matando proceso..."
  lsof -ti:8788 | xargs kill -9 2>/dev/null || true
fi

# Matar procesos wrangler
if pgrep -f "wrangler" > /dev/null 2>&1; then
  echo "  - Matando procesos wrangler..."
  pkill -9 -f "wrangler" 2>/dev/null || true
fi

# Matar procesos node relacionados con el proyecto
if pgrep -f "node.*netlabel" > /dev/null 2>&1; then
  echo "  - Matando procesos node del proyecto..."
  pkill -9 -f "node.*netlabel" 2>/dev/null || true
fi

# Matar procesos workerd (runtime de Cloudflare Workers)
if pgrep -f "workerd" > /dev/null 2>&1; then
  echo "  - Matando procesos workerd..."
  pkill -9 -f "workerd" 2>/dev/null || true
fi

sleep 1

# Ejecutar migraciones de base de datos
echo "🗄️  Ejecutando migraciones de base de datos..."
if npm run db:migrate -- --local > /dev/null 2>&1; then
  echo "✅ Migraciones aplicadas correctamente"
else
  echo "⚠️  Error al ejecutar migraciones o ya estaban aplicadas"
fi

# Forzar actualización del Service Worker tocando el archivo
echo "🔄 Forzando actualización del Service Worker..."
if [ -f "public/sw.js" ]; then
  touch public/sw.js
  echo "✅ Service Worker marcado para actualización"
fi

# Iniciar el servidor en background
echo "📡 Iniciando servidor en http://localhost:8788..."
npm run dev:build &
SERVER_PID=$!

# Esperar a que el servidor esté listo
echo "⏳ Esperando que el servidor esté listo..."
for i in {1..30}; do
  if curl -s http://localhost:8788 > /dev/null 2>&1; then
    echo "✅ Servidor listo!"
    break
  fi
  sleep 1
done

# Inicializar usuario admin si no existe
echo "👤 Verificando usuario admin..."
INIT_RESPONSE=$(curl -s -X POST http://localhost:8788/api/admin/init -H "Content-Type: application/json" 2>&1)
if echo "$INIT_RESPONSE" | grep -q "created successfully"; then
  echo "✅ Usuario admin creado (admin@netlabel.com / admin123)"
elif echo "$INIT_RESPONSE" | grep -q "already exists"; then
  echo "✅ Usuario admin ya existe"
else
  echo "⚠️  No se pudo verificar usuario admin"
fi

# Importar datos de Pueblo Nuevo si la base de datos está vacía
echo "📦 Verificando datos de Pueblo Nuevo..."
IMPORT_RESPONSE=$(curl -s -X POST http://localhost:8788/api/admin/import/pueblo-nuevo -H "Content-Type: application/json" 2>&1)
if echo "$IMPORT_RESPONSE" | grep -q "imported successfully\|Import completed"; then
  echo "✅ Datos de Pueblo Nuevo importados"
elif echo "$IMPORT_RESPONSE" | grep -q "already exists\|already imported"; then
  echo "✅ Datos de Pueblo Nuevo ya existen"
else
  echo "⚠️  No se pudo importar datos (puede que ya existan)"
fi

echo ""
echo "🎵 Netlabel corriendo en http://localhost:8788"
echo "   Admin: http://localhost:8788/admin"
echo "   Login: admin@netlabel.com / admin123"
echo ""
echo "💡 Si ves contenido desactualizado en el navegador:"
echo "   1. Haz un hard reload: Ctrl+Shift+R (Linux/Windows) o Cmd+Shift+R (Mac)"
echo "   2. O ejecuta: ./clear-sw-cache.sh"
echo ""

# Esperar al proceso del servidor (mantener script activo)
wait $SERVER_PID
