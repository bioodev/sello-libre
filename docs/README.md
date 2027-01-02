# Documentación de Sello Libre

## Referencia

- [context.md](context.md): propósito, audiencia, alcance y glosario.
- [features.md](features.md): detalle de cada función.
- [installation.md](installation.md): primer administrador, configuración y despliegue.
- [limitations.md](limitations.md): límites y pruebas.
- [design.md](design.md): sistema de diseño y pantallas del panel de administración.
- [architecture.md](architecture.md): componentes, datos, dependencias e infraestructura.
- [arquitectura.trama](arquitectura.trama): fuente del diagrama (`img/arquitectura.svg`).

## Decisiones (ADR)

- [adr/0001-mantener-ssr-cloudflare-como-demo-vs-cms-git.md](adr/0001-mantener-ssr-cloudflare-como-demo-vs-cms-git.md):
  mantener la app SSR en Cloudflare como demo de portafolio frente a migrar a un sitio estático con
  Sveltia CMS y GitHub; qué hacer si se retoma para un sello real.

## Guías

- [despliegue-cloudflare-pages.md](despliegue-cloudflare-pages.md): despliegue en Cloudflare Pages.
- [datos-de-prueba-produccion.md](datos-de-prueba-produccion.md): cómo poblar la base.
- [importar-netlabels.md](importar-netlabels.md): importación desde archive.org.
- [migracion-r2.md](migracion-r2.md): migrar audio de archive.org a R2.
- [migracion-endpoints-worker.md](migracion-endpoints-worker.md): de URLs `r2.dev` a `/api/files`.
- [r2-buenas-practicas.md](r2-buenas-practicas.md): servir archivos de R2 desde el worker.
- [web-interface-fixes.md](web-interface-fixes.md): correcciones de accesibilidad aplicadas.

## Planes y análisis (fechados)

- [plans/2026-01-24-plan-implementacion.md](plans/2026-01-24-plan-implementacion.md): plan inicial.
- [plans/2026-01-26-plan-integracion-youtube.md](plans/2026-01-26-plan-integracion-youtube.md):
  diseño de la integración con YouTube.
- [analisis/2026-12-31-auditoria-seguridad.md](analisis/2026-12-31-auditoria-seguridad.md): auditoría de seguridad para la demo pública.
- [analisis/2027-01-02-pendientes-seguridad.md](analisis/2027-01-02-pendientes-seguridad.md): pendientes de seguridad.
- [analisis/2026-01-24-analisis-critico.md](analisis/2026-01-24-analisis-critico.md): análisis del
  prototipo.
- [analisis/2026-12-30-osv-scanner.md](analisis/2026-12-30-osv-scanner.md): vulnerabilidades de
  dependencias (OSV-Scanner), 174 → 29; queda pendiente la migración a Astro 6.

Los planes y análisis describen el proyecto en su fecha; el estado actual está en `architecture.md`.
