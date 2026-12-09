# ADN Agencia · Portal de batallas TikTok LIVE

Sitio estático (HTML, CSS y JS, sin compilación) con tres páginas:

- `index.html`: portada con la batalla en vivo, un carrusel con las próximas batallas y el formulario de inscripción.
- `calendario.html`: calendario semanal.
- `normativas.html`: normas de TikTok LIVE.

Mientras `assets/config.js` no tenga `API_URL`, el portal funciona en **modo demo**: muestra batallas de ejemplo y el formulario no guarda nada.

## Conectar Google Sheets

1. Crea una hoja de cálculo de Google, por ejemplo "ADN · Batallas".
2. Entra en **Extensiones → Apps Script**, borra el contenido y pega el código de `apps-script/Code.gs`. Guarda.
3. En el editor, elige la función `setup` y pulsa **Ejecutar**. Acepta los permisos. Se crean las hojas **Batallas** e **Inscripciones**.
4. Haz clic en **Implementar → Nueva implementación → Aplicación web**, con esta configuración:
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier usuario**
5. Copia la URL que termina en `/exec` y pégala en `assets/config.js`, en el campo `API_URL`.
6. Sube el cambio a GitHub. Vercel vuelve a publicar el sitio automáticamente.

## Cómo se maneja el día a día (en la hoja "Batallas")

| id | fecha | hora | nivel | creador1 | creador2 | estado | link | ganador |
|---|---|---|---|---|---|---|---|---|
| B5 | 2026-12-10 | 19:30 | 3 | @dani.beats |  | abierta |  |  |

- **Batalla con cupo:** `estado = abierta` y `creador2` vacío.
- **Cuando alguien se inscribe:** el portal llena `creador2` y cambia el estado a `por_confirmar`. El WhatsApp de la persona queda guardado en la hoja **Inscripciones**, que no es pública.
- **Cuando ADN la aprueba:** cambia el estado a `confirmada`.
- **Durante la batalla:** cambia el estado a `en_vivo` y pega el enlace del LIVE en `link`.
- **Al terminar:** cambia el estado a `terminada` y escribe el ganador en `ganador`.
- **Si se cancela:** cambia el estado a `cancelada`.

Las horas se escriben en hora de El Salvador (UTC−6) y en formato 24 h (`20:00`).

## Niveles

- **Pestaña "Niveles":** aquí van los nombres de los niveles. La columna `nivel` lleva el número y la columna `nombre` lleva el nombre que ve la gente. Si cambias un nombre aquí, el portal lo muestra al instante.
- **Pestaña "Creadores":** aquí va la lista de creadores de ADN, con `usuario`, `nombre` y `nivel`. **Solo los creadores de esta lista pueden inscribirse.**
- **Cada batalla** lleva un `nivel`. Un creador solo puede inscribirse en batallas de su mismo nivel. Para permitir un nivel arriba o abajo, cambia `TOLERANCIA_NIVEL` a `1` en el script.
- **En el portal:** hay botones para filtrar las batallas por nivel. Al escribir su usuario en el formulario, el creador ve su nivel y solo las batallas compatibles.
- **Datos de ejemplo:** la función `cargarEjemplos` del script **borra** las batallas y los creadores actuales y carga ejemplos nuevos. Úsala solo para pruebas.
- **Después de cambiar el script:** ve a **Implementar → Gestionar implementaciones → editar → Versión nueva**. Así la URL se mantiene.
