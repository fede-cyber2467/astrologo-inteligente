# Sitio público de Uraluna (uraluna.com)

Sitio estático: HTML, CSS y un script mínimo (`js/espera.js`, la lista de espera), sin dependencias ni paso de armado. Se publica subiendo esta carpeta tal cual.

## Páginas y direcciones

| Página | Archivo | Dirección publicada |
|---|---|---|
| Inicio | `index.html` | `https://uraluna.com/` |
| Términos del servicio | `terminos/index.html` | `https://uraluna.com/terminos/` |
| Política de privacidad | `privacidad/index.html` | `https://uraluna.com/privacidad/` |
| Soporte y contacto | `soporte/index.html` | `https://uraluna.com/soporte/` |
| Eliminar cuenta (para Google Play) | sección de Soporte | `https://uraluna.com/soporte/#eliminar-cuenta` |

Estas direcciones son las que se cargan en App Store Connect y Play Console: no cambiarlas después.

## Verlo en la compu

Desde la carpeta del proyecto: `python3 -m http.server 8765` y abrir `http://localhost:8765/sitio-uraluna/`.
Los enlaces son relativos, así que funciona en cualquier carpeta o dominio.

## Inglés (más adelante)

El castellano queda en la raíz. El inglés va en `en/` con la misma estructura:
`en/index.html`, `en/terms/index.html`, `en/privacy/index.html`, `en/support/index.html`.
Al sumarlo: agregar en cada página las etiquetas `<link rel="alternate" hreflang="…">` (hay un comentario que marca dónde) y un enlace "English / Español" en la cabecera.

## Publicación

Está publicado en Cloudflare (Worker de archivos estáticos "uraluna", configurado en `wrangler.jsonc`), con los dominios uraluna.com, www.uraluna.com, uraluna.app y www.uraluna.app.
Para publicar cambios, desde esta carpeta y con Node 22: `npx wrangler deploy`.
`.assetsignore` lista lo que no se sube (este archivo y la configuración).

## Lista de espera

El formulario de la portada envía el correo a la función `lista-espera` del servidor (`servidor/supabase/functions/lista-espera`), que lo guarda en la tabla `lista_espera`. La tabla y la función se crearon el 3/12/2026 desde el panel de Supabase (editor de SQL y editor de funciones), porque la herramienta de línea de comandos no tenía sesión iniciada; el código del repositorio es el mismo que quedó publicado. Al publicar la app: quitar el formulario y enviar el aviso.

## Pendiente

- El precio no está publicado; va en la sección "Planes" de `index.html`.
- Los botones de las tiendas están como "Próximamente" (`<span class="tienda" aria-disabled="true">`): pasarlos a `<a href="…">` con las insignias oficiales cuando la app esté publicada.
