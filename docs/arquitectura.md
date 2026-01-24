

Aquí tienes un esquema detallado de la arquitectura propuesta. He diseñado este diagrama para visualizar cómo interactúan todos los componentes (Frontend, Backend, Base de Datos y Almacenamiento) dentro del ecosistema de Cloudflare.

### 1. Diagrama de Arquitectura (Mermaid)

Este diagrama muestra el flujo de datos, desde el usuario final hasta los servicios de Cloudflare.

```mermaid
graph LR
    subgraph CLIENTE
        U[Usuario Final / Navegador]
        A[Administrador / Dashboard]
    end

    subgraph CLOUDFLARE_EDGE [Infraestructura Cloudflare (Edge)]
        DNS[DNS Cloudflare]
        
        subgraph FRONTEND [Hosting Frontend]
            Astro[AstroJS + React<br>(Server Side Rendering)]
        end
        
        subgraph BACKEND [Edge API Logic]
            Hono[HonoJS Server<br>(Cloudflare Worker)]
        end
        
        subgraph STORAGE [Persistencia]
            D1[(Cloudflare D1<br>SQLite DB)]
            R2[(Cloudflare R2<br>Object Storage)]
        end
    end

    %% Flujos de Usuario
    U -->|HTTPS| DNS
    DNS --> Astro
    Astro -->|HTML/JS Hydration| U
    
    %% Flujos de API (Read)
    Astro -->|Fetch API GET /releases| Hono
    Hono -->|Query SQL| D1
    D1 -->|JSON Data| Hono
    Hono -->|JSON Response| Astro
    
    %% Flujos de Streaming (Audio)
    U -->|Request Audio| Hono
    Hono -->|Get Object| R2
    R2 -->|Stream MP3| Hono
    Hono -->|Audio Stream| U

    %% Flujos de Admin (Write)
    A -->|Login / Dashboard| Hono
    A -->|POST /upload-release| Hono
    Hono -->|Insert/Update| D1
    Hono -->|Upload File| R2
    Hono -->|Success| A

    style Astro fill:#f1f1f1,stroke:#333,stroke-width:2px
    style Hono fill:#e1f5fe,stroke:#0277bd,stroke-width:2px
    style D1 fill:#fff9c4,stroke:#fbc02d,stroke-width:2px
    style R2 fill:#fff9c4,stroke:#fbc02d,stroke-width:2px
```

---

### 2. Descripción de Componentes

#### **A. Frontend (Astro + React)**
*   **Ubicación:** Cloudflare Pages (o desplegado como función estática).
*   **Responsabilidad:** Entregar la interfaz visual (HTML/CSS).
    *   **Astro:** Maneja la estructura de las páginas, el enrutamiento y la optimización (SSR). Genera el HTML inicial para que el sitio sea rápido y SEO-friendly.
    *   **React (Islands):** Se utiliza para componentes interactivos aislados, como el **Reproductor de Audio Flotante** y las transiciones del Dashboard de Administración.
    *   **TailwindCSS:** Se encarga del estilo minimalista blanco/negro y las cuadrículas (grid) responsive.

#### **B. Backend / API (HonoJS)**
*   **Ubicación:** Cloudflare Workers.
*   **Responsabilidad:** Lógica de negocio y orquestación de datos.
    *   Sirve como una "API Edge" de baja latencia global.
    *   Autentica las peticiones del Dashboard Admin.
    *   Valida los datos antes de guardarlos en D1.
    *   **Streaming:** Actúa como intermediario seguro entre el usuario y R2 para reproducir audio (opcional: también se puede generar enlaces públicos firmados de R2 para que el usuario se conecte directamente a R2 y ahorre ancho de banda en el Worker).

#### **C. Capa de Datos (D1)**
*   **Ubicación:** Cloudflare D1 (SQLite distribuido).
*   **Responsabilidad:** Metadatos y datos estructurados.
    *   Almacena tablas relacionales: `Artists`, `Releases`, `Tracks`, `Users`, `Events`.
    *   Ventaja: Ofrece lecturas extremadamente rápidas desde cualquier ubicación geográfica.

#### **D. Almacenamiento de Archivos (R2)**
*   **Ubicación:** Cloudflare R2.
*   **Responsabilidad:** Archivos pesados y multimedia.
    *   Almacena los archivos de audio (`.mp3`, `.wav`) y las portadas de disco (`.jpg`, `.png`).
    *   Ventaja: Coste de salida de datos cero, perfecto para un netlabel que transfiere mucha música.

---

### 3. Flujo de Datos Escenario por Escenario

#### **Escenario 1: Usuario navega al Home (Catálogo)**
1.  **Browser** solicita `/`.
2.  **Cloudflare DNS** dirige la petición a **Cloudflare Pages**.
3.  **Astro** renderiza el HTML en el servidor (SSR).
4.  Durante el renderizado, Astro hace un `fetch` interno al **Worker Hono** (`GET /api/releases`).
5.  **Hono** consulta **D1** y obtiene la lista de lanzamientos.
6.  Astro inyecta los datos en el HTML y lo envía al **Usuario**.
7.  El JavaScript (React) se hidrata en el navegador para permitir interacciones como "Hover" en las tarjetas.

#### **Escenario 2: Usuario reproduce una canción**
1.  El usuario hace clic en "Listen" en un lanzamiento.
2.  El **Reproductor React** captura el evento.
3.  El reproductor solicita el stream de audio al endpoint del **Worker Hono** (`GET /api/stream/track_id`).
4.  **Hono** busca en **D1** la clave del archivo en R2 correspondiente a ese track ID.
5.  **Hono** recupera el archivo binario de **R2**.
6.  Hono envía el stream de bytes como respuesta al navegador, configurando los headers correctos (`Content-Type: audio/mpeg`).
7.  El elemento `<audio>` del navegador empieza a reproducir.

#### **Escenario 3: Admin sube un nuevo lanzamiento**
1.  El Admin accede al Dashboard (página protegida).
2.  Rellena el formulario: Título, Artista y sube la portada y el MP3.
3.  El formulario hace `POST` al **Worker Hono**.
4.  **Hono** valida el token de sesión del admin.
5.  **Hono** sube la portada y el MP3 a **R2** y genera las claves únicas.
6.  **Hono** ejecuta un `INSERT` en **D1** con los metadatos y las rutas de R2.
7.  **Hono** responde con éxito.
8.  Astro actualiza la UI del Admin.

### 4. Costos y Ventajas (Free Tier)
*   **Costo:** Cero (o cercano a cero si se escala). El plan Free de Cloudflare Workers, D1 y R2 es muy generoso para un netlabel independiente.
*   **Velocidad:** Al ser "Edge Computing", el servidor web y la base de datos están cerca del usuario, ya sea en Tokio, Nueva York o Buenos Aires.
*   **Mantenimiento:** No hay que gestionar servidores Linux ni configuraciones de Apache/Nginx. Todo es código desplegado.
