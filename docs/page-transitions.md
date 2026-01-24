Las page transitions (o transiciones de vista) en Astro son animaciones fluidas entre páginas que aprovechan la API nativa View Transitions del navegador para mejorar la experiencia de navegación en aplicaciones multipágina (MPA).  Estas transiciones preservan la continuidad visual al navegar, simulando el comportamiento de una SPA sin agregar JavaScript innecesario ni alterar la funcionalidad base del sitio. [docs.astro](https://docs.astro.build/es/guides/view-transitions/)

## Cómo funcionan
Astro intercepta los clics en enlaces y activa una transición suave, intercambiando el DOM (head y body) mientras mantiene elementos como estilos o scripts persistentes para evitar parpadeos.  El proceso incluye fases de preparación (carga del nuevo contenido), intercambio (swap del DOM) y finalización (ejecución de scripts y eventos como `astro:page-load`). [docs.astro](https://docs.astro.build/es/guides/view-transitions/)

## Directivas clave
- `transition:name`: Asigna un nombre único a elementos para que coincidan entre páginas saliente y entrante, permitiendo animaciones personalizadas. [docs.astro](https://docs.astro.build/es/guides/view-transitions/)
- `transition:persist`: Mantiene el estado de elementos (como contadores o videos en reproducción) al navegar. [youtube](https://www.youtube.com/watch?v=liSaqaNXTmk)
- `transition:persist-props`: Especifica propiedades a conservar en componentes React, Vue u otros frameworks. [docs.astro](https://docs.astro.build/es/guides/view-transitions/)

## Eventos disponibles
Astro ofrece eventos como `astro:before-swap` (antes del intercambio), `astro:after-swap` (post-intercambio) y `astro:page-load` (fin de navegación) para personalizar comportamientos, como restaurar temas oscuro/claro.  Estos se escuchan en el `document` y facilitan ajustes sin JavaScript pesado. [docs.astro](https://docs.astro.build/es/guides/view-transitions/)
