# Auditoría web moderna — Sello Libre

Fecha: 2026-12-31. Alcance: solo lectura. Código en `~/Desarrollo/sello-libre/src` y producción https://netlabel-web-astro.pages.dev.
Reglas: Web Interface Guidelines de Vercel (https://github.com/vercel-labs/web-interface-guidelines) más medición con Lighthouse y Chrome DevTools.
Números de línea tomados al leer los archivos. Otro agente edita `src/` en paralelo, así que pueden desplazarse unas líneas.
Informes Lighthouse completos: generados localmente, no versionados.

## 1. Resumen ejecutivo

Lighthouse (Chrome DevTools MCP). Categorías: Performance no la entrega esa herramienta (ver CWV abajo), Accesibilidad (A11y), Buenas prácticas (BP), SEO.

| Página | Dispositivo | A11y | BP | SEO |
|---|---|---|---|---|
| `/` | móvil | **83** | 100 | 69 |
| `/` | escritorio | **87** | 100 | 69 |
| `/releases/la-voz-de-la-energia` | móvil / escritorio | 92 / 92 | 100 / 100 | 69 / 69 |
| `/artists` | móvil / escritorio | 96 / 96 | 100 / 100 | 69 / 69 |
| `/about` | móvil / escritorio | 91 / 91 | 100 / 100 | 66 / 66 |

SEO 66–69 por una sola auditoría fallida, `is-crawlable`. Es el `X-Robots-Tag: noindex` deliberado del modo demo, **no es un error**. Sin esa cabecera el resto de auditorías SEO pasa (el 66 de `/about` es la misma causa con distinto peso). Al pasar a producción real hay que quitar el noindex.

Core Web Vitals en móvil emulado (375x812, CPU 4x, Fast 4G, caché desactivada, traza de DevTools). Es lab data; no hay datos CrUX para el dominio.

| Página | LCP | CLS | INP / TBT |
|---|---|---|---|
| `/` | **4,08 s** (TTFB 1,51 s; retraso de render 2,04 s) | 0,00 | sin interacción en la traza; sin bloqueos largos reportados |
| `/releases/la-voz-de-la-energia` | 2,16 s (TTFB 0,71 s; render 1,03 s) | 0,00 | idem |
| `/artists` | 2,15 s (TTFB 0,30 s; render 1,74 s) | 0,00 | idem |
| `/about` | 1,43 s (TTFB 0,35 s; render 1,08 s) | 0,00 | idem |

En las cuatro páginas el LCP está dominado por el **retraso de render**, no por la red. En `/` el elemento LCP es la portada (`img.cover-img`). Su tarjeta tiene `opacity:0` con animación `slideUp` más retardo escalonado, y la imagen tiene además un fade-in `.js .cover-img{opacity:0}` (ver H3). CLS es 0 en todo el sitio.

Diagnósticos principales:
- Cadena crítica de 4,0 s en `/`. Cada isla React es un `<script>` separado. Cola: `client.js` → `index.js` → `/api/auth/me`, una petición a `/api/auth/me` en cada carga de página.
- Fuentes de Google por `@import` dentro del CSS: CSS → `fonts.googleapis.com` → 3 `.woff2`.
- TTFB de `/` de 1,5 s: SSR con consultas N+1 a D1 (24 lanzamientos x 2 consultas).
- `preconnect` al propio origen (inútil).

Lo más grave en accesibilidad: **anclas anidadas** en las tarjetas de la home. El parser HTML las rompe y deja 24 enlaces vacíos (`link-name`). El botón «Escuchar» de cada tarjeta es **inalcanzable con teclado**. El menú móvil no gestiona el foco. Los `dark:` de Tailwind siguen el SO y no el selector de tema del sitio.

## 1b. Estado de los hallazgos (actualizado tras las correcciones)

Verificado en local (`wrangler pages dev`, D1 local, sin tocar producción). Lighthouse A11y después: `/` móvil **100** (antes 83), `/` escritorio **100** (87), `/releases/orilla` móvil **100** (92). SEO sigue en 69 por el noindex deliberado del modo demo. Comprobado a mano: Tab llega al botón «Escuchar ahora» y lo muestra; menú móvil a 375 px (aria-expanded, foco dentro, `inert`, Esc devuelve el foco); tema oscuro con SO claro y tema claro con SO oscuro; `prefers-reduced-motion` (sin marquee, sin entradas, scroll auto); reproductor (región, aria-live, movimiento con flechas, sliders de 24 px).

| Id | Estado | Commit |
|---|---|---|
| C1 anclas anidadas | corregido (enlace estirado en Home, Artista, Lanzamientos) | b443bbe |
| C2 botón escuchar por teclado | corregido (solo opacity, `:focus-within`, visible en `hover:none`) | b443bbe |
| A1 variante `dark` | corregido | b443bbe |
| A2 colores fijos de ReleasePage | corregido (variables del tema); admin y formularios admin pendientes | b443bbe |
| A3 menú móvil | corregido | 40a3f37 |
| A4 skip link / `main#contenido` | corregido (foco a main tras navegar) | 40a3f37 |
| A5 reduced motion | corregido | b443bbe |
| A6 LCP / TTFB | corregido: sin opacity:0 en primera fila, fuentes por `<link>`, consultas de la home 48 a 2, `auth/me` diferido. Sin remedir LCP en emulación | b443bbe, 40a3f37 |
| A7 reproductor | corregido (safe areas, teclado, aria-live, sliders, i18n, compacto en móvil); `window.netlabel?.addToPlaylist?.` en los `onclick` | 236ba31, b443bbe |
| A8 ▶ por pista en táctil | corregido | b443bbe |
| A9 Modal / login | corregido (`Modal`, `LoginModal`, `login.astro`) | f874e06 |
| M1 aria-label con texto visible | corregido | b443bbe, 40a3f37 |
| M2 contraste (insignias, btn-accent) | corregido | b443bbe |
| M3 iconos falsos del pie | corregido | f874e06 |
| M4 objetivos táctiles | corregido en cabecera, enlaces de artista y player | b443bbe, 40a3f37 |
| M5 i18n | parcial: ReleasePage, ArtistsPage, ArtistPage, menú, player, login, título/meta de `/en/`, listas y editor de admin (claves `adminUi`, `artistPage`); pendiente resto de páginas admin (dashboard, importar, ajustes) y `/artist/*` | 40a3f37, 03a471a |
| M6 fuentes | corregido: autoalojadas en `public/fonts` (OFL, latin, swap, preload de título y cuerpo); sin Google Fonts ni en la CSP | 57b24e1 |
| M7 theme-color | corregido (metas con media y actualización al cambiar tema); `manifest.json` sin tocar | 40a3f37 |
| M8 encabezados / `…` | parcial: «Release Info» ya no es h3, `tabular-nums`, `alt=""` en tarjetas; `…` tipográfico en textos visibles | b443bbe |
| M9 service worker | parcial: quitado `console.log`; estrategia de `/` pendiente | 40a3f37 |
| M10 `transition: all` | corregido (propiedades concretas en CSS y clases `transition-colors`/`transition-[width]`) | d256869 |
| B1-B7 | pendientes (B4 parcial: `touch-action: manipulation` global y `overscroll-contain` en lista del player; B6 parcial: `auth/me` diferido) | |
| Trabajo mayor | `alert()`/`confirm()` del admin sustituidos por regiones `role=status/alert`, `<dialog>`/`Modal` y errores por campo (10aacdf); `client:idle` en player y auth, `client:visible` en YouTube (4e859c1); fuentes autoalojadas (57b24e1). Pendiente: cache en el borde, revisión manual del admin con sesión, remedir LCP en producción. LCP local móvil (CPU 4x, Fast 3G, datos de demo): 832–1316 ms antes, 966–1219 ms después (ruido mayor que el efecto; el render delay de ~0,6 s domina y no depende de la imagen) | 10aacdf, 4e859c1 |

## 2. Hallazgos priorizados

### CRÍTICO

**C1. Enlaces de tarjeta vacíos por `<a>` anidados y `<button>` dentro de `<a>`**
- `src/components/pages/HomePage.astro:112-154` (envoltorio `<a class="block">`, botón en 117-127, enlaces de artista en 137-144).
- Reglas: «`<button>` para acciones, `<a>` para navegación»; semántica HTML antes que ARIA; botones con nombre accesible.
- Verificado en producción: `.release-card > a` contiene 0 hijos con texto. El HTML se parsea como un `<a>` vacío que se cierra antes del primer `<a>` de artista. Lighthouse `link-name` = 24 nodos, y `agent-accessibility-tree` falla. Es la causa principal del 83/87 de la home. Además hay 24 `<a>` vacíos en el orden de tabulación: tabular 24 veces en silencio. `onclick="event.stopPropagation()"` en los enlaces de artista es un parche sobre este problema.
- Arreglo: no anidar. Patrón «enlace estirado»:
  ```astro
  <div class="release-card group relative">
    <a href={url} class="block after:absolute after:inset-0">  <!-- cubre la tarjeta -->
      <CoverImage .../> <p class="font-bold">{title}</p>
    </a>
    <p class="relative z-10"> <a href={artistUrl}>{artist}</a> </p>
    <button class="relative z-10 ...">Escuchar</button>
  </div>
  ```
  El mismo patrón (botón `▶` dentro de `<a>`) aparece en `src/components/pages/ArtistPage.astro:257-259` y `:322-324`.

**C2. El botón «Escuchar ahora» de las tarjetas no es accesible con teclado**
- `src/styles/global.css:292-308` (`.play-overlay{opacity:0;visibility:hidden}` y sólo `.group:hover .play-overlay{visibility:visible}`), `HomePage.astro:116-129`.
- Reglas: «interactive elements need keyboard handlers / visible focus»; «Media controls need keyboard support».
- Verificado: `button.focus()` no recibe el foco (`visibility:hidden`). Un usuario de teclado o lector de pantalla no puede reproducir desde la home. Tampoco aparece con `:focus-within`.
- Arreglo: `.group:hover .play-overlay, .group:focus-within .play-overlay{opacity:1;visibility:visible}`. Mejor: sacar el botón del overlay y mostrar siempre una variante compacta.

### ALTO

**A1. `dark:` de Tailwind no sigue el tema elegido (variante basada en `prefers-color-scheme`)**
- `src/styles/global.css:1-5` (no hay `@custom-variant dark`). Afecta a todos los `dark:*` (`Navbar.astro:34,72,105`, `MobileMenu.tsx:201,212,223`, `DarkModeToggle.tsx:284`, `NavbarAuth.tsx:29,44,54`).
- Regla: dark mode coherente.
- Verificado: las 28 reglas `.dark\:*` del CSS compilado están dentro de `@media (prefers-color-scheme: dark)`, y ninguna usa `.dark`. Con SO en claro y tema «oscuro» elegido: el anillo de foco `ring-black` es invisible sobre fondo `#0a0a0a`, el menú móvil sale con fondo blanco sobre el resto oscuro, y los hover quedan mal.
- Arreglo (Tailwind 4): `@custom-variant dark (&:where(.dark, .dark *));`

**A2. Páginas de lanzamiento (y otras) usan colores fijos que desaparecen en tema oscuro**
- `src/components/pages/ReleasePage.astro:156,161,264,301,313,325,332` (`border-black`, `bg-gray-50`, `hover:bg-gray-100`, `text-gray-500`), `:204` (botón `bg-black border-black` sobre `#0a0a0a`), `:269`.
- Verificado en tema oscuro: bordes `rgb(0,0,0)` sobre `rgb(10,10,10)` (invisibles). El botón «Reproducir» es negro sobre casi negro. El `hover:bg-gray-100` pinta la fila de pista de gris claro bajo texto claro. Lighthouse reporta contraste 4,09:1 en `text-gray-500` sobre `#0a0a0a` y 4,39:1 sobre `#f3f4f6` (17 nodos).
- Arreglo: usar las variables del tema (`border-current`, `bg-(--bg-secondary)`, `text-(--text-secondary)`), como ya hace la home. Y `text-gray-500` → `text-gray-400` en oscuro / `text-gray-600` en claro.

**A3. El menú móvil abre como diálogo pero no gestiona foco ni estado**
- `src/components/MobileMenu.tsx:190-204`, `Navbar.astro:32-42,125-137`.
- Reglas: foco y teclado; sheets con `overscroll-behavior: contain`; ARIA coherente.
- Verificado en producción: tras abrir, `document.activeElement` sigue siendo el botón de hamburguesa. `aria-expanded` permanece `"false"` con el menú abierto (el botón es Astro y el estado vive en React). El fondo no es `inert` y no hay trampa de foco. El diálogo tiene `overscroll: auto`. Escape sí cierra.
- Arreglo: sincronizar `aria-expanded` desde el evento (`button.setAttribute('aria-expanded', String(open))`), mover el foco al primer enlace o al botón «Cerrar» al abrir, devolverlo al disparador al cerrar, `inert` en `<main>/<footer>` y `overscroll-contain` en el panel.

**A4. Sin «skip link» ni destino `id` en `<main>`**
- `src/layouts/Layout.astro:337-340`.
- Regla: «include skip link for main content». Verificado: 0 skip links; `main` sin `id`. El primer Tab cae en el logo y luego en 3 enlaces de navegación más el selector de tema/idioma en cada página.
- Arreglo: `<a href="#contenido" class="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] ...">Saltar al contenido</a>` y `<main id="contenido" tabindex="-1">`. Con `scroll-padding-top: 5rem` en `html` por el header sticky.

**A5. `prefers-reduced-motion` casi no se respeta**
- `src/styles/global.css:340-342` (marquee `animation: marquee 20s linear infinite`), `:187` (glitch), `html{scroll-behavior:smooth}` (global.css ~línea 38), `HomePage.astro:95,100,111,171`, `ArtistsPage.astro:56` (`slideUp` con `opacity:0` inline), y la regla `@media (prefers-reduced-motion)` del final solo cubre `.cover-frame` (`global.css:1124`).
- Reglas: «Honor prefers-reduced-motion»; «Autoplay motion >5 s needs pause/stop».
- Verificado con `prefers-reduced-motion: reduce` emulado: sigue corriendo `marquee` infinito (20 s), `slideUp` en h1 y tarjetas, y `scroll-behavior: smooth`.
- Arreglo: bloque global `@media (prefers-reduced-motion: reduce){ *,::before,::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important} .marquee-content{animation:none} }`. El marquee es decorativo con texto duplicado: marcarlo `aria-hidden="true"` (`HomePage.astro:101-104`).

**A6. LCP de la portada retrasado artificialmente y TTFB alto en la home**
- `HomePage.astro:111` (tarjeta con `opacity:0` + `slideUp` + `animation-delay: index*50ms`), `global.css:1103-1110` (`.js .cover-img{opacity:0}` hasta el evento load), `HomePage.astro:54-84` (24 x 2 consultas a D1 con `Promise.all` y `map`).
- Regla: imágenes críticas con `fetchpriority="high"` (ya lo tienen); rendimiento.
- Medido: LCP 4,08 s con 2,04 s de retraso de render y 1,51 s de TTFB. La imagen termina de descargarse a los ~2,0 s y se pinta unos 2 s después.
- Arreglo: no ocultar con opacity:0 las seis primeras tarjetas (`index<6`) ni el h1; animar sólo `transform`. Para el fade de portada, usar `.js .cover-img:not([loading=eager])`. Reducir las consultas: una consulta con `IN (...)` para artistas y pistas, o agrupar con una sola `leftJoin`. Cachear la home con `Cache-Control: s-maxage` en Cloudflare.

**A7. Reproductor: no hay alternativa de teclado al arrastre, ni región/aria-live, ni safe areas, controles pequeños**
- `src/components/player/AudioPlayer.tsx:303-322` (arrastre sólo con puntero), `:372-391` (contenedor), `:435-443,492-501` (sliders `h-1`), `:352-359` (botón de restaurar `fixed bottom-4 left-4`).
- Reglas: «Drag/swipe gestures need tap/click and keyboard alternatives», «Full-bleed layouts need `env(safe-area-inset-*)`», «Async updates need `aria-live="polite"`», `touch-action: manipulation`.
- Verificado en producción (móvil 375x812):
  - El player ocupa 320x314 px y flota a 8 px del borde inferior. No hay `env(safe-area-inset-*)` en el CSS (tampoco en el botón de restaurar), así que sobre el indicador de inicio de iOS se solapa. `clampPosition` (`:37-48`) ignora las áreas seguras. Además tapa casi 40 % de la pantalla.
  - Sin `role="region"`/`aria-label` y sin región `aria-live`: no se anuncia el cambio de pista.
  - Los `range` miden 284x4 y 192x4 px: objetivo táctil insuficiente (WCAG 2.5.8 pide ≥ 24 px). El pulgar del volumen es de 8 px.
  - `touch-action-manipulation` (`:441,499`) **no es una clase de Tailwind** (es `touch-manipulation`); el `touch-action` computado de los sliders es `auto`.
  - No hay forma de mover el player con teclado.
  - Todos los textos están en inglés fijo («Player», «Toggle playlist», «Clear Playlist»…), sin i18n.
  - Faltan estilos de foco explícitos en los botones de la lista (`:521-546`); hereda sólo el contorno global.
  - Antes de hidratar, `window.netlabel` (definido en `Layout.astro:346-349`) existe sin `addToPlaylist`, y los `onclick` en línea (`HomePage.astro:123`) lanzarían `TypeError`.
- Arreglo: `role="region" aria-label="Reproductor"`, `<div aria-live="polite" class="sr-only">{currentTrack.title}</div>`, `bottom: max(8px, env(safe-area-inset-bottom))` / `left: max(8px, env(safe-area-inset-left))` en `clampPosition` y en el botón de restaurar. En el handle de arrastre, `tabIndex=0` + flechas (`onKeyDown`), `touch-manipulation` y `h-6` con `py-2` en los sliders (o `min-height:24px`). Comprobar `window.netlabel?.addToPlaylist?.(...)`.

**A8. Pistas de la página de lanzamiento: botón de reproducir invisible en táctil**
- `ReleasePage.astro:279-291` (`opacity-0 group-hover:opacity-100 focus:opacity-100`).
- Reglas: «Hover & interactive states», táctil.
- Verificado en emulación móvil (`hover: none`): `opacity: 0` computado en el botón «▶» de cada pista. El usuario táctil no ve ningún control por pista (sólo el botón general «Reproducir»); el hueco queda invisible pero activo.
- Arreglo: `opacity-100 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100`, o `@media (hover:hover)`.

**A9. Modal y formularios de acceso sin semántica de diálogo ni anuncio de errores**
- `src/components/ui/Modal.tsx:43-75`, `LoginModal.tsx:57-115`, `src/pages/login.astro:46-51,80,104`.
- Reglas: formularios, `aria-live`, foco.
- `Modal`: sin `role="dialog"`, `aria-modal`, `aria-labelledby`; sin cierre con Escape; sin foco inicial ni trampa de foco; el clic en el fondo lo cierra (se pierde lo escrito). Los bordes y fondos son fijos blanco/negro, sin tema.
- `LoginModal` y `login.astro`: el bloque de error no tiene `role="alert"`, no se enfoca el primer campo con error, el correo no deshabilita `spellcheck`, las cadenas mezclan español e inglés («Cancel», «Login», «Contraseña»), y en `login.astro:80,104` el texto es «Logging in...» con tres puntos. `login.astro:3` importa `useEffect` de `astro:js` sin uso.
- Arreglo: `role="alert"` o `aria-live="polite"` en el contenedor de error; `aria-invalid` + `aria-describedby`; `spellCheck={false}` y `autoCapitalize="none"` en el correo; «Entrando…».

### MEDIO

**M1. Nombres accesibles que no contienen el texto visible (WCAG 2.5.3)**
- `HomePage.astro:124` (`aria-label="Play {titulo} by {artista}"` frente al texto visible «▶ ESCUCHAR AHORA»), `ReleasePage.astro:212` (`"Play La voz…"` frente a «▶ REPRODUCIR»), `Navbar.astro:106` (`aria-label="Switch language"` frente al texto «EN»).
- Lighthouse `label-content-name-mismatch`: 23 nodos en home móvil, 2 en lanzamiento, 1 en artistas/about/home escritorio.
- Además el `aria-label` está en inglés en un sitio en español. Arreglo: que el nombre empiece por el texto visible, p. ej. `Escuchar ahora: ${titulo}, de ${artista}` y `Cambiar idioma a English`, localizados con `t.*`.

**M2. Contraste insuficiente**
- Lighthouse `color-contrast`: 25 nodos en home (insignia `.badge` «LP/EP/SGL» 2,42:1, `global.css` ~`.badge` con `opacity-50` en `HomePage.astro:147`), 17 en lanzamiento (`text-gray-500`, ver A2), 1 en about (`btn-accent`: `#fff` sobre `#ff6b35` = 2,83:1 en oscuro; sobre `#ff3d00` en claro, ~3,6:1, también falla).
- Arreglos: quitar `opacity-50` del contenedor de la insignia o subirlo a ≥ 0,7; el botón de acento con texto `#000` en oscuro (≈ 7:1) o acento más oscuro `#d62f00` en claro; `text-gray-600` para texto secundario en claro.

**M3. Pie de página: iconos «deshabilitados» falsos con `aria-label` en `<span>`**
- `src/components/Footer.astro:218-236` (aparece cuando no hay redes configuradas).
- Lighthouse `aria-prohibited-attr` en todas las páginas (3 nodos).
- Se muestran 3 iconos de relleno con `opacity:.25` y borde discontinuo, ruido visual en producción. Arreglo: no renderizar el bloque si `socialLinks.length === 0`, o dejarlos `aria-hidden="true"` sin `aria-label`. Esto solo arregla la regla «aria-prohibited-attr» de las 8 mediciones.

**M4. Objetivos táctiles pequeños en tarjetas y en el selector de idioma/tema**
- `HomePage.astro:137-144` (enlaces de artista de 18 px de alto, ≥ 18 nodos en `target-size`; 21 en la home móvil), `Navbar.astro:34,105`, `DarkModeToggle.tsx:284`, `NavbarAuth.tsx:44,54` (`min-h-[36px]`, bajo el ideal de 44).
- Verificado: 22 elementos interactivos < 24 px en la home móvil. El `button, a {min-height:44px}` de `global.css:~1000` (solo ≤ 768 px) no alcanza a los enlaces en línea.
- Arreglo: `inline-block py-1.5` en los enlaces de artista (≥ 24 px) y `min-h-11 min-w-11` en los botones del header.

**M5. Contenido en español con textos fijos en inglés (y metadatos no localizados en `/en/`)**
- Fijos en inglés dentro de páginas en español: `ReleasePage.astro:163` («Release Info»), `:231` («by»), `:303` («No tracks available…»), `:314` («More from»), `:212`/`:288` («Play …»), `Navbar.astro:35,106` y `MobileMenu.tsx:204-240` («Open menu», «Mobile navigation», «Menu», «Releases»/«Artists»/«About» sin traducir), `ArtistsPage.astro:83` («No artists yet.»), `Footer.astro:222`.
- Fijos en español dentro de `/en/`: `HomePage.astro:89` (`title="Sello Libre - Últimos lanzamientos"`), y los `<title>`, `description` y `keywords` del Layout vienen de BD/ajustes sin variante por idioma. Verificado: en `/en/` `lang="en"` es correcto y el h1 sale en inglés, pero `document.title` = «Sello Libre - Últimos lanzamientos» y `meta description` está en español.
- Regla: i18n; `lang` correcto. Arreglo: mover cada cadena a `src/i18n/locales/*.json` y usar `t.*`; `title` por locale.

**M6. Gráfica: `@import` de Google Fonts en CSS y sin `preload`/`font-display` propio**
- `src/styles/global.css:2`.
- Reglas: «Critical fonts: preload with `font-display: swap`», `preconnect` para CDN.
- Medido: cadena CSS → `fonts.googleapis.com` → 3 `.woff2` (1,9–2,7 s en el perfil móvil). Hay `preconnect` al propio origen (`Layout.astro:233`, sin efecto) y `dns-prefetch` a `archive.org` pero ninguno a `fonts.googleapis.com`/`fonts.gstatic.com`. El `display=swap` sí se pasa en la URL.
- Arreglo: autoalojar con `@fontsource` o `astro:assets` Fonts, o `<link rel="preconnect">` + `<link rel="stylesheet">` en `<head>` y `rel=preload` de la fuente de `h1`. Quitar `preconnect href={siteUrl}`.

**M7. `theme-color` fijo y color-scheme sin sincronizar**
- `Layout.astro:114` (`<meta name="theme-color" content="#000000">`), `public/manifest.json` (`theme_color #000000`, `background_color #ffffff`).
- Regla: «`<meta name="theme-color">` matches page background». En claro el fondo es `#f5f5f0`. Arreglo: dos metas con `media="(prefers-color-scheme: ...)"` y actualizar la meta desde `applyTheme()`.
- Sí hay `color-scheme` en `<html>` vía script en línea (bien); falta el `color-scheme` declarativo en CSS para el primer pintado sin JS.

**M8. Jerarquía de encabezados y tipografía**
- `ReleasePage.astro:162` (`<h3>Release Info</h3>` aparece antes del `<h1>` en el DOM y sin `<h2>` previo; verificado: H3, H1, H2).
- `ArtistsPage.astro:60-71` repite el nombre del artista en el `alt` de la imagen y en el texto (el enlace se anuncia «Nombre Nombre»; usar `alt=""`).
- Sin `text-wrap: balance` en titulares (`h1.font-display`), sin `tabular-nums` en duraciones (`ReleasePage.astro:276`, `AudioPlayer.tsx:453`), `...` en lugar de `…` en `placeholder`/estados (`LoginModal`, `login.astro:80`, `SettingsForm.tsx:273-419`, `FileUpload.tsx:32`, `MarkdownEditor.tsx:26-29`, `ArtistForm.tsx:147,162`).

**M9. Servicio de trabajo (SW) y logs**
- `Layout.astro:353-363`: `console.log("Service Worker registered")` en producción; los fallos solo se registran por consola. El SW precachea `/` (HTML SSR dinámico), lo que puede servir una portada vieja con sesión o tema desactualizados. Revisar la estrategia de `/`.

**M10. `transition: all` y `transition-all`**
- `global.css:242,754,782,852` y `transition-all` en `AdminDashboard.astro:121-227`, `ArtistPage.astro:257,259,322,324`, `AdminArtistsListPage.astro:70,93,102`, `FileUpload.tsx:170`, `R2Migrator.tsx:245`.
- Regla: «Never `transition: all`». Arreglo: listar `transition-colors`, `transition-[transform,box-shadow]`, etc. Además `.btn-brutalist` mueve `box-shadow` (no compositor) y `.footer-social-link:hover` también.

### BAJO

- **B1. Formularios de administración** (`src/components/admin/*`, `src/components/pages/admin/*`): 33 `<input>/<textarea>/<select>` y solo 5 con `autocomplete`; `FormInput.tsx:36-45` no pone `name` explícito de DOM, `autocomplete`, `spellCheck={false}` en URLs, ni `aria-invalid`/`aria-describedby` en errores (`:46-50`); no hay `beforeunload` para cambios sin guardar; los errores de subida usan `alert()` nativo (`FileUpload.tsx:69-103`, `AdminReleaseEditorPage.astro:545-663`) en lugar de región `aria-live`. Las eliminaciones sí piden `confirm()` (bien).
- **B2. Pie de página**: enlaces de `target="_blank"` sin indicar «nueva pestaña» (`Footer.astro:178-198`), y los separadores `•` no están ocultos a lectores.
- **B3. Demo banner**: estilos en línea y `12px` fijos (`Layout.astro:326-335`); cumple el rol `note` pero no usa tokens del tema. No se oculta al hacer scroll, ocupa ~40 px en móvil.
- **B4. `overscroll-behavior`/`touch-action`**: ninguna regla global de `touch-action: manipulation` en `a, button` (el viewport sí bloquea el retraso de 300 ms según Lighthouse, pero la guía pide declararlo); no hay `-webkit-tap-highlight-color` ni `overscroll-behavior` en el reproductor con lista (`AudioPlayer.tsx:511`, `max-h-48 overflow-y-auto` sin `overscroll-contain`).
- **B5. Datos de marca**: «Sello Libre», «Creative Commons» y nombres de artista no llevan `translate="no"`.
- **B6. `ClientRouter` con `transition:persist` en 4 islas** (Navbar auth, tema, player, menú): cada navegación vuelve a pedir `/api/auth/me` desde `NavbarAuth`; considerar pasar el estado de sesión del servidor como prop.
- **B7. Sin un anuncio de cambio de ruta**: Astro `ClientRouter` anuncia la navegación con un `aria-live` propio, pero el `<title>` de `/en/` queda en español (ver M5).

## 3. Revisión manual: resumen por área

- **Teclado**: primer Tab → logo (sin skip link, A4). Foco visible correcto en la mayoría (outline global 3 px `var(--accent)`, `global.css:474`). Botón de las tarjetas inalcanzable (C2). Menú móvil sin gestión de foco (A3). Player sin atajos ni movimiento por teclado (A7).
- **Lector de pantalla** (árbol de accesibilidad): 24 enlaces sin nombre en la home (C1); `aria-label` que no incluye el texto visible (M1); 3 `<span aria-label>` en el pie (M3); botones de iconos con `aria-label` correcto, pero en inglés.
- **Contraste**: claro y oscuro con fallos (M2, A2).
- **`prefers-reduced-motion`**: no se respeta salvo en las portadas (A5).
- **Zoom 200 %**: no se probó con zoom real; solo se comprobó que a 375 px no hay desbordamiento horizontal (`scrollWidth` = `clientWidth` = 375) y que el viewport no bloquea el zoom.
- **375 px**: sin scroll horizontal. El player de 320 px de ancho + 314 px de alto es muy intrusivo (A7).
- **Safe areas iOS**: ausentes (A7). No se emuló un dispositivo iOS real, la conclusión se basa en que no hay ningún `env(safe-area-inset-*)` en el CSS servido ni en los estilos en línea del player.
- **`touch-action`**: clase inexistente (A7); asa de arrastre sí tiene `touch-none`.
- **Tamaño de objetivos**: 22 elementos < 24 px en la home móvil (M4); los botones del player sí son de 44 px por la regla móvil global.
- **`lang` en `/en/`**: `lang="en"` correcto, `og:locale=en_US`, hreflang es/en/x-default presentes; pero título y metadatos en español (M5).
- **Consola**: no se auditó el volcado completo de la consola; el SW escribe un `console.log` en cada carga (M9).

## 4. Ya cumple

- Viewport correcto, sin bloqueo de zoom; `<html lang>` dinámico y `hreflang` es/en/x-default; `og:*`, Twitter Card y JSON-LD presentes.
- Best Practices = 100 en las 8 mediciones; CLS = 0 en todas las páginas.
- Imágenes de portada con `width`/`height`, `loading=lazy` fuera de pantalla (18/24 en home), `eager` + `fetchpriority=high` en las seis primeras, `srcset`/`sizes` con miniaturas WebP y caché inmutable de 1 año.
- Foco visible global (`:focus-visible` 3 px de acento); botones de icono con `aria-label`; formularios de login con `label`/`for`, `autocomplete` correcto (`email`, `current-password`) y tipos adecuados.
- Fechas con `toLocaleDateString` (Intl) según idioma; tema aplicado antes del primer pintado (sin parpadeo) y persistente con ViewTransitions; `color-scheme` fijado en `<html>`.
- Prefetch desactivado para `/admin`, `/login`, `/api` y descargas; fade-in de portadas con variante de movimiento reducido; cabeceras de seguridad (CSP en archivos, `X-Frame-Options`, HSTS).
- Botones del reproductor de 44 px en móvil; Escape cierra el menú móvil.

## 5. Arreglos rápidos (< 15 min cada uno)

1. `@custom-variant dark (&:where(.dark, .dark *));` en `global.css` (A1).
2. Bloque global `prefers-reduced-motion` + `aria-hidden` en el marquee (A5).
3. `:focus-within` en `.group:hover .play-overlay` (C2).
4. Skip link + `id` en `<main>` + `scroll-padding-top` (A4).
5. Footer: no renderizar iconos de relleno si no hay redes (M3). Sube A11y en todas las páginas.
6. `opacity-100 md:opacity-0 md:group-hover:opacity-100` en los botones de pista (A8).
7. `aria-expanded` sincronizado y `overscroll-contain` en el menú móvil (parte de A3).
8. `touch-manipulation` (nombre correcto) y `h-6` en los sliders del player (parte de A7).
9. `safe-area-inset-bottom/left` en el player y su botón de restaurar (parte de A7).
10. Quitar `opacity-50` de la insignia y `text-gray-500` → color con contraste (M2/A2, parcial).
11. Eliminar `<link rel="preconnect" href={siteUrl}>` y añadir `preconnect` a `fonts.googleapis.com`/`fonts.gstatic.com` (M6).
12. Traducir `aria-label` y cadenas fijas de `Navbar`, `MobileMenu`, `AudioPlayer` y `ReleasePage` (M5, M1 parcial).
13. `role="alert"` en los errores de login y `spellCheck={false}` en correo (A9 parcial).
14. `theme-color` por esquema (M7).
15. Cambiar `...` por `…` en textos y placeholders (M8).

## 6. Trabajo mayor

- **Reestructurar las tarjetas de la home y artista** con el patrón de enlace estirado (C1). Afecta a CSS, marcado y a los selectores de `.release-card`. Estimación: 1–2 h con revisión visual.
- **Migrar colores fijos de `ReleasePage`, `Modal`, `LoginModal`, formularios y admin a variables de tema** (A2); revisar todo `border-black`, `bg-white`, `text-gray-*`.
- **Accesibilidad del reproductor** (A7): región, `aria-live`, arrastre con teclado, tamaño de sliders, safe areas, i18n y modo compacto en móvil.
- **Diálogos** (`Modal`, menú móvil): foco, trampa, `inert`, Escape, `aria-modal`; valorar `<dialog>` nativo o Radix/Headless UI (A3, A9).
- **Rendimiento de la home** (A6): reducir consultas N+1, cachear en el borde, no ocultar el LCP; autoalojar fuentes (M6); aplanar la cascada de islas (`client:idle`/`client:visible` para MobileMenu, AudioPlayer y NavbarAuth, y pasar la sesión desde el servidor en vez de `/api/auth/me`).
- **i18n completa** (M5): `title`/`description`/`keywords` por idioma y cadenas de páginas públicas, admin y player.
- **Admin**: `autocomplete`/`spellcheck`, errores en línea con `aria-describedby`, aviso de cambios sin guardar, y sustituir `alert()` (B1).

## 7. Limitaciones

- Lighthouse en esta herramienta no puntúa Performance; se midió LCP/CLS con trazas de DevTools (móvil con CPU 4x y Fast 4G; escritorio no trazado). INP no se pudo medir sin interacciones reales: no hay datos de campo (CrUX).
- No se probó VoiceOver/NVDA reales ni un iPhone real. La conclusión de safe areas es por ausencia de reglas.
- Las pantallas de `/admin` y `/artist` requieren sesión y se revisaron solo en código.
- Navegador restaurado a `about:blank`, emulación reseteada y `localStorage` de pruebas (tema, lista del reproductor) borrado. No se dejaron mocks ni `page.route`.
