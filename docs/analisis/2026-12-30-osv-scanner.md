# Análisis de dependencias con OSV-Scanner

- **Fecha:** 2026-12-30
- **Herramienta:** osv-scanner v2.8.1 (osv-scalibr 0.5.4), base de datos de osv.dev consultada en línea.
- **Comando:** `osv-scanner scan source -r .`
- **Repositorio:** sello-libre

## Resumen

| Severidad | Antes | Después |
|---|---|---|
| Críticas | 2 | 1 |
| Altas | 60 | 8 |
| Medias | 93 | 16 |
| Bajas | 19 | 4 |
| Sin puntuación | 0 | 0 |
| **Total de vulnerabilidades** | **174** | **29** |
| Paquetes afectados | 35 | 8 |

La severidad es la que reporta osv-scanner (CVSS máximo del grupo de alias). Los recuentos cuentan avisos (GHSA/RUSTSEC) por paquete y versión, de modo que un mismo paquete en dos versiones cuenta dos veces.

## Archivos analizados

`package-lock.json` (npm). No hay otros manifiestos reconocibles.

## Arreglos aplicados

Solo actualizaciones dentro del mismo major, sin cambios de código.

- `npm update --ignore-scripts`: renueva el lockfile dentro de los rangos `^` (Astro 5.18.2, `@astrojs/cloudflare` 12.6.13, `drizzle-orm`, `hono`, `h3`, `vite`, `wrangler`, etc.). `package.json` no cambió en rangos.
- `overrides` nuevos en `package.json` para transitivas: `js-yaml@4.1.1` → `^4.3.3`, `undici@7.14.0` → `^7.30.1`, `ws@8.18.0` y `ws@8.23.1` → `^8.23.4`.
- Script `audit:osv` en `package.json` (requiere el binario `osv-scanner`).

## Verificación

- `npm run build`: correcto (≈45 s) antes y después.
- `npm run typecheck`: 271 errores antes, 270 después (los errores conocidos de `AGENTS.md`; no se introdujeron nuevos).
- No hay pruebas automatizadas. No se desplegó ni se probó `wrangler pages dev`.

## Decisiones pendientes

- Astro 5 → 6 junto con `@astrojs/cloudflare` 13: concentra casi todo lo que queda (1 crítico y varios altos). Requiere un plan de migración y prueba en Pages.
- `zod` 3 → 4 en la copia de Astro/miniflare; `sharp` 0.35 con Astro 6.
- `domutils`/`css-what` (vía `svgo`) y `esbuild` son herramientas de build; se resuelven con las actualizaciones mayores anteriores.

## CI pendiente

Este repositorio no tiene workflows en `.github/workflows/` (su espejo a GitHub no tiene permiso para crearlos). Propuesta para agregar a mano desde GitHub:

```yaml
name: OSV-Scanner
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
  schedule:
    - cron: '30 12 * * 1'
permissions:
  contents: read
jobs:
  scan-scheduled:
    if: github.event_name != 'pull_request'
    permissions: { actions: read, contents: read, security-events: write }
    uses: google/osv-scanner-action/.github/workflows/osv-scanner-reusable.yml@v2.8.1
  scan-pr:
    if: github.event_name == 'pull_request'
    permissions: { actions: read, contents: read, security-events: write }
    uses: google/osv-scanner-action/.github/workflows/osv-scanner-reusable-pr.yml@v2.8.1
```

## Hallazgos restantes

| Paquete | Versión | IDs (OSV) | Severidad (CVSS máx.) | Entorno | Corregido en | Motivo para no arreglar |
|---|---|---|---|---|---|---|
| `astro` | 5.18.2 | GHSA-26w7-cxv4-gfx2, GHSA-2pvr-wf23-7pc7, GHSA-376h-93r7-7g6f, GHSA-4g3v-8h47-v7g6, GHSA-7pw4-f3q4-r2p2, GHSA-8hv8-536x-4wqp, GHSA-98hj-9722-w3j8, GHSA-f48w-9m4c-m7f5, GHSA-j687-52p2-xcff, GHSA-jrpj-wcv7-9fh9, GHSA-mh32-jxcr-mh9f, GHSA-r3h5-4585-7x3w, GHSA-xr5h-phrj-8vxv | Crítica (9.8) | dev | 7.4.7 | Los arreglos están en Astro 6 y 7 (mayor): cambia la API de integraciones y el adaptador de Cloudflare, y puede afectar el despliegue en Pages. Decisión pendiente; el grupo incluye los avisos de severidad crítica y alta. |
| `sharp` | 0.34.5 | GHSA-f88m-g3jw-g9cj, GHSA-rgj7-g3m4-5g8c, GHSA-wq5f-xc86-pv6w | Alta (8.9) | prod | 0.35.5 | Viene de `astro` 5 (procesamiento de imágenes en build/dev); la 0.35.5 llega con Astro 6 o se puede forzar, pero no se probó el cambio de binarios nativos en Pages. |
| `zod` | 3.25.76 | GHSA-mrhx-c7xc-m3w5 | Alta (8.2) | prod | 4.6.6 | Copia de `astro` 5 (y `miniflare`); el arreglo es zod 4 (mayor). |
| `domutils` | 3.2.2 | GHSA-42h4-gpjh-8xhf, GHSA-5pwf-qwq7-cwxj, GHSA-67qx-9g9r-35qr, GHSA-f3vc-4w2g-4762, GHSA-pvqx-4ghw-x6gp, GHSA-qx47-vpjg-465w | Alta (7.5) | dev | 4.1.0 | Dependencia de `svgo` (dentro de Astro); arreglo es salto mayor (4.x). |
| `css-what` | 7.0.0 | GHSA-2xp8-p559-r942, GHSA-4x64-245j-54h4, GHSA-9j36-46c5-8qff | Media (5.3) | dev | 8.1.0 | Dependencia de `svgo` (dentro de Astro); arreglo es salto mayor (8.x). |
| `esbuild` | 0.18.20 | GHSA-67mh-4wv8-2f99 | Media (5.3) | dev | 0.25.0 | Copia anidada de una herramienta de desarrollo; el arreglo es salto de minor en serie 0.x (0.25). |
| `esbuild` | 0.27.7 | GHSA-g7r4-m6w7-qqqr | Baja (2.5) | dev | 0.28.1 | Herramienta de build; corrección 0.28 (minor en serie 0.x). |
| `@astrojs/cloudflare` | 12.6.13 | GHSA-88gm-j2wx-58h6 | Baja (2.2) | prod | 13.1.10 | El arreglo exige `@astrojs/cloudflare` 13 (mayor), que depende de Astro 6. Severidad baja. |


## Cómo reproducir

```bash
osv-scanner scan source -r .                       # tabla
osv-scanner scan source -r . --format json > /tmp/osv.json
```

Requiere el binario `osv-scanner` (https://google.github.io/osv-scanner/); no es una dependencia del proyecto. Los resultados cambian con el tiempo porque la base de avisos se actualiza.
