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

| id | fecha | hora | creador1 | creador2 | estado | link | ganador |
|---|---|---|---|---|---|---|---|
| B1 | 2026-12-10 | 19:30 | @dani.beats |  | abierta |  |  |

- **Batalla con cupo:** `estado = abierta` y `creador2` vacío.
- **Cuando alguien se inscribe:** el portal llena `creador2` y cambia el estado a `por_confirmar`. El WhatsApp de la persona queda guardado en la hoja **Inscripciones**, que no es pública.
- **Cuando ADN la aprueba:** cambia el estado a `confirmada`.
- **Durante la batalla:** cambia el estado a `en_vivo` y pega el enlace del LIVE en `link`.
- **Al terminar:** cambia el estado a `terminada` y escribe el ganador en `ganador`.
- **Si se cancela:** cambia el estado a `cancelada`.

Las horas se escriben en hora de Caracas (UTC−4) y en formato 24 h (`20:00`).
