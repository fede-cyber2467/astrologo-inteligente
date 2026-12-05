# Uraluna · Guía de traspaso

Escrita el 3/12/2026 para quien continúe el proyecto. Cuenta qué hay, cómo se corre, cómo se publica y qué quedó pendiente.

## Qué es

Uraluna es una app de astrología en español. Calcula la carta natal en el propio dispositivo y un astrólogo de inteligencia artificial la interpreta. El nombre del repositorio y de la carpeta ("Astrólogo Inteligente") es el anterior; el producto se llama Uraluna.

Tiene cuatro partes:

| Parte | Carpeta | Qué es |
|---|---|---|
| La app | raíz: `index.html`, `js/`, `css/`, `img/`, `datos/`, `biblioteca/` | Web estática en JavaScript puro, sin armado ni dependencias instaladas. Es todo el producto. |
| El envoltorio para tiendas | `movil/` | Capacitor. Empaqueta la web de arriba como app nativa. Hoy solo tiene el proyecto de iOS. |
| El servidor | `servidor/supabase/` | Funciones y base de datos en Supabase: cuentas, plan, topes de uso, y el paso de las consultas al modelo de IA. |
| El sitio público | `sitio-uraluna/` | uraluna.com: portada, términos, privacidad, soporte y lista de espera. Tiene su propio `LEEME.md`. |

## La app (raíz)

Archivos de `js/`, de lo más importante a lo accesorio:

- `motor.js`: cálculo astronómico (posiciones, casas, tránsitos).
- `calculos.js`: revolución solar, numerología y demás cálculos del plan completo.
- `reglas.js`: las reglas de interpretación y los puntajes.
- `textos.js`: los textos que arma la app sin IA.
- `app.js`: la interfaz.
- `confidente.js` y `confidente-ui.js`: la conversación con el astrólogo.
- `voces.js`: los cinco personajes y la lectura en voz alta.
- `amor.js`: la pestaña Amor (clima de amor del día, la pregunta al oráculo y los mejores días del mes). No usa IA; con el plan gratis deja una pregunta por día.
- `cuenta.js`: sesión, plan y llamadas al servidor. Ahí están la dirección de Supabase y la clave pública.
- `biblioteca.js`: búsqueda en las dieciocho obras clásicas.
- `personas.js`, `extras.js`, `manual.js`: los astrólogos, vínculos y compatibilidad, y el resto.
- `vendor/supabase.js`: la librería de Supabase, copiada adentro.

**Para verla en la compu**, desde la raíz:

```bash
python3 -m http.server 8765 --bind 127.0.0.1
```

y abrir `http://127.0.0.1:8765/`. El sitio público queda en `http://127.0.0.1:8765/sitio-uraluna/`.

**Pruebas** de los cálculos:

```bash
node pruebas/calculos.prueba.js
```

**La biblioteca** (`biblioteca/*.json`) se genera a partir de textos de dominio público con `python3 herramientas/armar_biblioteca.py`. Los textos fuente (`biblioteca/fuentes/*.txt`) no están en el repositorio.

## El envoltorio (movil/)

Con Node 22:

```bash
cd movil && npm install && npm run sync
```

`npm run sync` copia la web a `movil/www` y la pasa al proyecto nativo. Después se abre `movil/ios/App` en Xcode. El identificador de la app es `app.uraluna`.

**No hay proyecto de Android todavía**, aunque el sitio dice "iPhone y Android". Falta sumar `@capacitor/android` y generarlo.

## El servidor (servidor/supabase/)

Proyecto de Supabase: `mptlqsvtlhxhpuhvbicw`.

| Función | Qué hace |
|---|---|
| `astrologo` | Recibe la consulta, verifica la sesión y el tope del plan, y llama al modelo de IA (Anthropic). No guarda el contenido. |
| `voz` | Convierte una respuesta en audio (Google Cloud Text-to-Speech). |
| `eliminar-cuenta` | Borra la cuenta de quien lo pide. |
| `lista-espera` | Anota un correo desde el sitio público. No pide sesión. |

Tablas: `cuentas` (plan y vencimiento), `uso` (contadores por día) y `lista_espera`. Las migraciones están en `servidor/supabase/migrations/`.

Los topes de cada plan están en `functions/_compartido/comun.ts`: gratis, una consulta en total; pago, 5 por día y 60 por mes.

**Claves.** Ninguna clave privada está en el código. Las de Anthropic (`ANTHROPIC_API_KEY`) y Google (`GOOGLE_TTS_KEY`) están cargadas como secretos en el panel de Supabase, en Edge Functions → Secrets. La única clave que figura en el código es la pública (`sb_publishable_…`), que está pensada para eso.

**Cómo se publica.** Con la herramienta de Supabase (`npx supabase login`, y después `npx supabase functions deploy <nombre>` desde `servidor/`). La última vez (`lista-espera` y su tabla) se hizo a mano desde el panel web porque no había sesión iniciada en la terminal.

## El sitio público (sitio-uraluna/)

Está en Cloudflare, como Worker de archivos estáticos llamado `uraluna`, con los dominios uraluna.com y uraluna.app. Para publicar cambios, con Node 22:

```bash
cd sitio-uraluna && npx wrangler deploy
```

Las direcciones de términos, privacidad y soporte están cargadas en las tiendas: no hay que cambiarlas.

## Accesos que hacen falta

Cada uno lo tiene que dar Fede desde su cuenta, invitando a la persona. No se comparten contraseñas.

| Servicio | Para qué | Cómo |
|---|---|---|
| GitHub (`fede-cyber2467/astrologo-inteligente`) | El código | Invitar como colaborador |
| Supabase | Base, funciones y secretos | Invitar a la organización |
| Cloudflare | Publicar el sitio; los dominios | Invitar como miembro de la cuenta |
| App Store Connect | Subir versiones a Apple | Sumar como usuario con rol de desarrollador o gestor de apps |
| Google Play Console | Subir versiones a Google | Invitar como usuario |
| Anthropic y Google Cloud | Solo si hay que rotar claves o mirar el gasto | Invitar al proyecto de cada uno |

## Estado al 5/12/2026

- **La app todavía no se envió a ninguna tienda.** La fecha de salida depende de subirla y de que la aprueben.
- Apple: el identificador `app.uraluna` está registrado y la ficha "Uraluna: Astrólogo y Carta" está creada en App Store Connect (versión 1.0, en preparación, idioma principal español de España). Ya están cargados los textos, las seis capturas, las respuestas de privacidad (publicadas) y la clasificación por edad (13+). Cristian tiene rol de gestor de apps con acceso a Uraluna. Falta el precio, el acuerdo de apps de pago con los datos bancarios (lo hace Fede), las compras dentro de la app (no hay nada implementado), subir la versión desde Xcode, probarla en TestFlight y mandarla a revisión.
- Google Play: la cuenta de desarrollador (Cielo Austral Apps) no terminó la verificación de identidad, así que todavía no puede publicar. Tampoco existe el proyecto de Android.
- El sitio está publicado con los botones de las tiendas en "Próximamente" y la lista de espera funcionando.
- En la lista de espera hay una fila de prueba (`prueba@uraluna.com`) para borrar antes de mandar el aviso.

## Pendientes

**De producto**
- Proyecto de Android.
- Poner el precio en la sección "Planes" del sitio y pasar los botones de las tiendas a enlaces reales.
- Definir el plan gratis: hoy da una sola consulta. Hay un competidor directo que regala cinco por día.
- Plan anual.
- Versión en inglés del sitio (la estructura está descripta en `sitio-uraluna/LEEME.md`).

**Ideas de marketing que son cambios en la app**
- Tarjeta para compartir cada respuesta como imagen.
- Notificaciones diarias con la voz de cada astrólogo.
- Botón para invitar a alguien a comparar cartas desde Vínculos.
- Medición: saber de qué anuncio viene cada instalación y cada suscripción.

**Al publicar la app**
- Mandar el único correo a la lista de espera, borrar la tabla y sacar el formulario del sitio.

## Marketing

Los documentos de marketing (narrativa, competencia, plan de lanzamiento, banco de 30 piezas, ficha de las tiendas, mails y nota de prensa, lista de creadores) no están en este repositorio porque es público. Pedírselos a Fede.

## Convenciones

- Todo en castellano: nombres de archivos, variables, comentarios y mensajes de commit.
- Los textos que ve el usuario van en español neutro, con tuteo.
- Sin dependencias ni paso de armado en la web: lo que está en `js/` es lo que corre.
- Un commit por cambio, con el mensaje contando qué cambió para el usuario.
