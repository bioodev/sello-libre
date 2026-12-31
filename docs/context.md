# Contexto

## Propósito

> Estado: demo de portafolio. Partió como propuesta para un sello independiente que no se concretó
> (ver [ADR 0001](adr/0001-mantener-ssr-cloudflare-como-demo-vs-cms-git.md)).

Sello Libre es un sitio para que un sello o netlabel independiente publique su catálogo: lanzamientos,
artistas y audio en streaming. Está pensado para la cultura netlabel, donde la música se distribuye
gratis bajo licencias libres o Creative Commons y suele estar alojada en archive.org.

## Audiencia

- **Oyentes:** navegan el catálogo y escuchan sin registrarse.
- **Administración del sello:** carga artistas y lanzamientos, sube archivos, importa catálogos y
  edita la identidad del sitio.
- **Artistas:** pueden registrarse con rol `artist` (funcionalidad incompleta).
- **Desarrolladores:** quien quiera desplegar su propio sello en Cloudflare.

## Alcance

Incluye catálogo, fichas de artista, reproductor persistente, panel de administración, importación
desde archive.org, migración de audio a R2, videos de YouTube, SEO y sitio bilingüe (ES/EN).

No incluye venta, pagos, estadísticas de escucha ni distribución a plataformas de streaming.

## Glosario

- **Netlabel:** sello que publica en línea, normalmente gratis y con licencias libres.
- **Lanzamiento (release):** álbum, EP o single con número de catálogo y pistas.
- **Número de catálogo:** identificador del lanzamiento dentro del sello (p. ej. `SL001`).
- **Fuente de respaldo (`fallbackUrl`):** URL externa del audio, usada si R2 no tiene el archivo.
- **Clave R2 (`fileKeyR2`):** ruta del archivo de audio en el bucket R2.
- **D1, R2, KV:** base SQLite, almacenamiento de objetos y almacén clave-valor de Cloudflare.
