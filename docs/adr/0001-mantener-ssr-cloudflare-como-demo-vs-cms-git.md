# 0001. Mantener la app SSR en Cloudflare como demo frente a un sitio estático con CMS en git

- **Estado:** Accepted (2026-12-31)
- **Revisar si:** el proyecto se retoma para un sello real.

## Contexto

Sello Libre nació como propuesta para un potencial cliente (un sello independiente) que no se
concretó. Quedó como una aplicación completa: Astro 5 en modo servidor sobre Cloudflare Pages, con
D1 (catálogo, usuarios, sesiones, ajustes), R2 (audio e imágenes), autenticación propia, panel de
administración, cuentas de artista, streaming con rangos e importación desde archive.org (ver
[architecture.md](../architecture.md)).

Después, otros sitios se construyeron con un enfoque más simple: sitio estático y **Sveltia CMS**
sobre GitHub, donde el contenido vive como archivos en el repositorio y se edita desde un panel que
hace commits. Ese enfoque resultó más eficiente de mantener y prácticamente gratis.

Surgió la pregunta de si Sello Libre debería migrar a ese modelo.

## Comparación

| Aspecto | SSR en Cloudflare (actual) | Estático + Sveltia CMS + GitHub |
|---|---|---|
| Costo | Casi cero: planes gratuitos de Pages, D1 y R2 (R2 no cobra salida) | Cero: hosting estático; el contenido está en git |
| Mantenimiento | Alto: autenticación, sesiones, migraciones, adaptador de Cloudflare, dependencias de servidor | Bajo: sitio estático y un CMS que solo hace commits |
| Superficie de ataque | Amplia. La auditoría de 2026-12 encontró admin inicial con clave por defecto, cookie sin `httpOnly`, registro abierto de artistas y proxy de imágenes abierto | Mínima: sin login propio, sin base de datos ni endpoints de escritura |
| Edición de contenido | Panel propio con roles (`admin`, `artist`) | Panel de Sveltia; quien edita necesita acceso al repositorio |
| Cuentas de artista | Sí (registro y panel propio, aún básico) | No, salvo agregar un backend aparte |
| Audio | R2 servido por `/api/stream` con rangos; respaldo en archive.org | No cabe en git: R2 público con dominio propio o archive.org |
| Importación desde archive.org | Endpoint del panel | Script de build o local que genere archivos de contenido |
| Funciones dinámicas futuras (estadísticas, ventas) | Posibles sobre la base actual | Requieren volver a agregar backend |
| Valor como portafolio | Alto: muestra autenticación, D1/Drizzle, bindings de Cloudflare, streaming | Menor para este caso: el patrón ya está en otros proyectos |

La diferencia de costo es marginal. La diferencia real está en la complejidad y en la superficie de
ataque.

## Decisión

Mantener la arquitectura actual **como demo de portafolio** y no migrarla
ahora. Se redespliega con las correcciones de seguridad de 2026-12 (`/api/admin/init` protegido por
`ADMIN_INIT_TOKEN` y cerrado por defecto) y se documentan los límites que siguen abiertos.

### Datos de la demo

La base de producción conserva un catálogo importado desde archive.org de un netlabel chileno, con
música bajo licencias Creative Commons (49 de 50 lanzamientos con licencia; variantes BY-NC-SA,
BY-NC-ND, BY-NC y BY-ND). Se decide mantenerlo como catálogo de ejemplo, porque la demo no tiene
fines comerciales, y cumplir la atribución: cada página de lanzamiento muestra su licencia CC con
enlace, y el aviso de demo lo explica. A futuro se prefiere usar el catálogo de un sello propio,
hoy solo disponible como respaldo en Wayback Machine.

## Consecuencias

- El proyecto sigue mostrando una app full-stack en Cloudflare, que es lo que aporta al portafolio.
- Los límites conocidos (cookie sin `httpOnly`, registro abierto de artistas, proxy de imágenes,
  dependencias que exigen Astro 6) quedan documentados en el README y no se corrigen hasta retomar
  el proyecto.
- La demo no debe usarse con datos ni cuentas reales.

## Si se retoma para un sello real

Recomendación: **sitio estático con Astro + Sveltia CMS + R2 para el audio**, salvo que las cuentas
de artista sean imprescindibles.

- Se reutilizan el diseño, el reproductor persistente (`AudioPlayer.tsx`), las páginas públicas, el
  esquema de datos (como colecciones de contenido) y la lógica de importación desde archive.org
  (como script).
- Se eliminan autenticación, sesiones, D1 y el panel propio.
- Si hacen falta cuentas de artista, evaluar primero dar acceso de edición limitado en el CMS; un
  backend propio solo si el cliente lo justifica.

## Alternativas consideradas

1. **Migrar ya a estático + Sveltia CMS.** Descartada por ahora: sin cliente no compensa el trabajo,
   y se perdería lo que el proyecto demuestra.
2. **Endurecer la app actual para producción** (cookie `httpOnly`, verificación de artistas, proxy
   restringido, Astro 6). Pospuesta hasta que exista un uso real.
3. **Archivar el proyecto.** Descartada: tiene valor como demo.
