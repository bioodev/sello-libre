<div align="center">

<h1>
  <img src="docs/img/logo-card.svg" alt="Sello Libre" width="420">
</h1>

<p><b>Música libre, catálogo abierto.</b></p>

<p>Plataforma web para sellos y netlabels independientes<br>que publican con licencias Creative Commons.</p>

<sub>Demo de portafolio: no usar con cuentas ni datos personales reales.</sub>

<p>
  <a href="LICENSE"><img src="https://img.shields.io/badge/licencia-MIT-blue" alt="Licencia MIT"></a>
  <img src="https://img.shields.io/badge/astro-5-BC52EE" alt="Astro 5">
  <img src="https://img.shields.io/badge/cloudflare-pages%20%C2%B7%20D1%20%C2%B7%20R2-F38020" alt="Cloudflare Pages, D1 y R2">
</p>

<p>
  <a href="https://netlabel-web-astro.pages.dev">Demo</a> ·
  <a href="#uso-rápido">Uso</a> ·
  <a href="#instalación">Instalación</a> ·
  <a href="docs/README.md">Documentación</a>
</p>

<p><img src="docs/img/loop.gif" alt="Recorrido animado por el catálogo de Sello Libre" width="560"></p>

</div>

## Destacados

<table>
<tr>
<td width="50%"><b>💿 Catálogo y artistas</b><br>Álbumes, EP y singles con número de catálogo y licencia.</td>
<td width="50%"><b>▶️ Reproductor continuo</b><br>Sigue sonando mientras se navega.</td>
</tr>
<tr>
<td width="50%"><b>🛠️ Panel de administración</b><br>Artistas, lanzamientos, portadas, audio y ajustes.</td>
<td width="50%"><b>📥 Importación</b><br>Trae colecciones desde archive.org.</td>
</tr>
<tr>
<td width="50%"><b>🌐 Español e inglés</b><br>Rutas en inglés bajo /en/.</td>
<td width="50%"><b>🤖 Legible por agentes</b><br>llms.txt y versión Markdown de lanzamientos y artistas.</td>
</tr>
</table>

## Uso rápido

Abre la [demo](https://netlabel-web-astro.pages.dev). El catálogo es de ejemplo y cada lanzamiento
indica su licencia.

<p align="center">
  <img src="docs/img/portada.png" alt="Portada con los últimos lanzamientos" width="880">
</p>

<p align="center">
  <img src="docs/img/catalogo.png" alt="Catálogo agrupado por tipo de lanzamiento" width="880">
</p>

<p align="center">
  <img src="docs/img/reproductor.png" alt="Página de un lanzamiento con el reproductor flotante abierto" width="880">
</p>

Las capturas usan los datos ficticios de `scripts/seed.sql`.

## Instalación

Necesitas Node.js 22 (probado con 22.20) y una cuenta de Cloudflare: `npm run dev` usa un bucket R2
remoto y pide `wrangler login`.

```bash
npm install
npm run db:migrate        # aplica migrations/ en la base D1 local
npm run db:seed           # datos ficticios de ejemplo
npm run dev               # http://localhost:8788
```

El primer administrador, las variables y el despliegue están en
[docs/installation.md](docs/installation.md).

## Arquitectura

<p align="center">
  <img src="docs/img/arquitectura.svg" alt="Diagrama de arquitectura de Sello Libre" width="880">
</p>

Astro renderiza en Cloudflare y React se usa en islas. Detalle en
[docs/architecture.md](docs/architecture.md); el diagrama sale de
[docs/arquitectura.trama](docs/arquitectura.trama) con [Trama](https://github.com/bioodev/trama).

## Límites

- Demo de portafolio, sin versiones publicadas. Para un uso real conviene otra arquitectura
  ([ADR 0001](docs/adr/0001-mantener-ssr-cloudflare-como-demo-vs-cms-git.md)).
- Las pruebas automatizadas cubren solo el acceso al audio y `tsc` no pasa limpio.
- Quedan avisos de vulnerabilidades en dependencias que piden versiones mayores.
- El registro de artistas viene desactivado: si se activa, no verifica quién reclama un perfil.

El resto está en [docs/limitations.md](docs/limitations.md).

## Documentación

- [Funciones](docs/features.md)
- [Índice de la documentación](docs/README.md)

## Autoría y licencia

Enrique Fernández Mora ([@bioodev](https://github.com/bioodev)). Construido con agentes de IA.

MIT. Los metadatos de `src/data/pueblo-nuevo-muestra.json` pertenecen a sus autores y se distribuyen
con su licencia Creative Commons original (CC BY-NC-SA 4.0).
