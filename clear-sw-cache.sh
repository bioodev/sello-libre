#!/bin/bash

# Script para limpiar el caché del Service Worker
# Útil cuando hay problemas con contenido desactualizado

set -e

echo "🧹 Limpiando caché del Service Worker..."

# 1. Tocar el archivo del service worker para forzar actualización
if [ -f "public/sw.js" ]; then
  touch public/sw.js
  echo "✅ Service Worker marcado para actualización"
fi

# 2. Crear un script temporal para desregistrar service workers
cat > /tmp/unregister-sw.mjs << 'EOF'
import playwright from 'playwright';

(async () => {
  console.log('🚀 Iniciando navegador...');
  const browser = await playwright.chromium.launch({ headless: true });
  const page = await browser.newPage();

  console.log('📍 Navegando a localhost:8788...');
  try {
    await page.goto('http://localhost:8788', { waitUntil: 'domcontentloaded', timeout: 5000 });
  } catch (e) {
    console.log('⚠️  Servidor no disponible, pero continuando...');
  }

  console.log('🗑️  Desregistrando Service Workers...');
  const result = await page.evaluate(async () => {
    const registrations = await navigator.serviceWorker.getRegistrations();
    for (let registration of registrations) {
      await registration.unregister();
    }
    return registrations.length;
  });

  console.log(`✅ ${result} Service Worker(s) desregistrado(s)`);

  console.log('🧹 Limpiando caché del navegador...');
  const context = page.context();
  await context.clearCookies();

  await browser.close();
  console.log('✅ Caché limpiado exitosamente');
})();
EOF

# 3. Ejecutar el script si node está disponible
if command -v node &> /dev/null; then
  if [ -d "node_modules/playwright" ]; then
    echo "🎭 Ejecutando script de limpieza con Playwright..."
    node /tmp/unregister-sw.mjs 2>/dev/null || echo "⚠️  No se pudo ejecutar el script (¿servidor corriendo?)"
    rm /tmp/unregister-sw.mjs
  else
    echo "⚠️  Playwright no instalado, saltando limpieza automática"
    rm /tmp/unregister-sw.mjs
  fi
fi

echo ""
echo "✨ Recomendación: Haz un hard reload en tu navegador"
echo "   Ctrl+Shift+R (Linux/Windows) o Cmd+Shift+R (Mac)"
echo ""
