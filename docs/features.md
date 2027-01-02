# Funciones

- **Catálogo y artistas.** Lanzamientos (álbum, EP, single) con número de catálogo, pistas, licencia
  y descripción en Markdown, y estado borrador, publicado u oculto. Fichas de artista con biografía en Markdown, foto y canal de YouTube opcional.
- **Reproductor persistente.** Flotante y arrastrable, con lista de reproducción. Sobrevive a la
  navegación (View Transitions) y guarda lista y posición en `localStorage`.
- **Doble fuente de audio.** `/api/stream/[id]` sirve desde R2 con soporte de rangos y, si falla o no
  hay archivo, desde la URL de respaldo (por ejemplo, archive.org).
- **Panel de administración.** CRUD de artistas y lanzamientos, ajustes del sitio (nombre, logo,
  textos, SEO, redes), subida de portadas y audio a R2.
- **Importación de netlabels.** Importa JSON generado desde colecciones de archive.org
  (`scripts/scrape-netlabel.py`) y migra el audio de archive.org a R2 conservando el respaldo.
- **Registro de artistas.** Cuentas con rol `artist`, separadas del rol `admin`.
- **Videos de YouTube.** Muestra los últimos videos de un canal a partir de su RSS público.
- **Bilingüe.** Español por defecto y rutas en inglés bajo `/en/`.
- **SEO.** `/sitemap.xml` (es/en con alternates y `lastmod`), `robots.txt` dinámico, metas Open Graph y
  Twitter por página (portada del lanzamiento o `/og.png`) y JSON-LD `MusicAlbum`/`MusicGroup`.
- **Agentes de IA.** `/llms.txt` y `/llms-full.txt`, y versión Markdown de cada lanzamiento y artista
  publicados añadiendo `.md` a la URL (`/releases/<slug>.md`, también bajo `/en/`).
- **PWA.** Manifiesto y service worker.
- **Diseño** minimalista en blanco y negro, con modo oscuro.
