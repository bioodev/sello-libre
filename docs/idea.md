quiero diseñar la arquitectura de un proyecto. es un sitio web para un netlabel. la inspiracion es el sitio del sello ninja tune. debe tener 2 paginas principales, el home que tiene el catalogo de lanzamientos, y el catalogo de artistas. ademas debe haber un reproductor de audio flotante e interactivo donde el usuario puede ir agregando el contenido desde los releases o artistas para que se reproduzcan. creo que el proyecto podria funcionar con cloudflare workers con hono para el backend, cloudflare r2 para almacenar la musica y servirla, cloudflare d1 para almacenar la informacion. ademas se requiere un dashboard administrador para editar artistas y lanzamientos. 

se requiere un frontend con astrojs con react
tailwindcss
diseño minimalista blanco y negro, diseño plano cuadrado colores solidos
stack free tier de cloudflare, dns, workers, almacenamiento r2, base de datos sql d1, honojs servidor backend, astrojs para frontend

---

netlabel webpage - ninja tune clone

# navbar
logo - menu: artists, releases, shop, events - icons menu: mailing list, contacto, rrss, search, shop, login, register

# home

content
grid 6 x n

cards con last releases:
-cover art => on hover buton listen para agregar al playlist del audio player
- album title
- artist name

audio stream player
floating bottom left de la pantalla
playlist
timeline
botones play, stop, clear playlist, close

# artists
content 
grid 6 x n
-artist profile image => on click abre pagina de artista
- artist name

# artist page
full width grid 2 columnas

columna 1
imagen artista
biografia
proximos eventos

columna 2
artist name
sellos
playlist featured tracks
albums => grid 3 columnas con cards con los discos y el titulo
singles =>  grid 3 columnas con cards con los discos y el titulo


footer
Contact Us About Us Customer Support Terms & Conditions Privacy Policy Sustainability Reservation of Rights - AIPodcast Vinyl Downloads Big Dada Counter Brainfeeder Just Isn't Music Publishing
