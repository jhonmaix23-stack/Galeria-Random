# Guía paso a paso · Nuestra Galería

Esta guía explica, sin conocimientos técnicos previos, cómo conectar y publicar tu galería.
Solo necesitas hacer **3 cosas**: crear un proyecto en Supabase, ejecutar **un archivo SQL** y pegar dos datos en `app.js`.

La galería es una app web instalable (PWA) hecha con HTML, CSS y JavaScript sin frameworks: fotos, videos, favoritos, reacciones, comentarios, **historias**, **selección múltiple** y **papelera con cuenta atrás**, todo en tiempo real.

---

## 1. ¿Qué base de datos usar? (recomendación)

**Usa Supabase, plan gratuito** (https://supabase.com).

¿Por qué? Esta web no solo guarda datos: también necesita **inicio de sesión** (correo y contraseña), **almacenamiento de fotos y videos**, **seguridad** (que cada quien solo pueda borrar lo suyo) y **tiempo real** (que los comentarios y reacciones aparezcan solos). Supabase incluye las cuatro cosas en un mismo sitio y su plan gratuito sobra para una galería familiar o de amigos:

- Base de datos PostgreSQL
- Autenticación de usuarios (correo + contraseña, recuperar contraseña)
- Almacenamiento de archivos (bucket `fotos`, hasta 50 MB por archivo)
- Realtime (comentarios, reacciones, favoritos y fotos en vivo)
- Seguridad por filas (RLS) ya incluida en `schema.sql`

> Los límites del plan gratuito (número de proyectos, espacio, tráfico) los cambia Supabase de vez en cuando: puedes consultarlos en https://supabase.com/pricing.
>
> **¿Y Neon u otro PostgreSQL?** Neon es un excelente PostgreSQL, pero **solo** es base de datos: no tiene login, ni almacenamiento de fotos, ni tiempo real. Para usar Neon habría que montar un servidor/backend aparte. No es necesario para esta web; quédate con Supabase.

### ¿Ya tienes proyecto en Supabase?

En `app.js` (líneas 8 y 9) ya vienen puestas la URL y la clave pública del proyecto de Supabase de esta galería. Si usas ese mismo proyecto, **sáltate el paso 2** y ve directamente al **paso 3** (ejecutar `schema.sql`). Si creas otro proyecto distinto, cambia esos dos datos por los del nuevo.

---

## 2. Crear tu proyecto en Supabase

1. Entra en https://supabase.com y pulsa **Start your project** (puedes entrar con GitHub o con tu correo).
2. Pulsa **New project**.
3. Rellena:
   - **Organization / Name**: el nombre que quieras (por ejemplo `Nuestra Galería`).
   - **Database Password**: una contraseña fuerte. **Apúntala** (no la necesitarás para la web, pero Supabase la pide).
   - **Region**: la más cercana a ti (por ejemplo, Europa → *Frankfurt* o *Ireland*; América → *East US*).
4. Pulsa **Create new project** y espera 1–2 minutos a que termine de prepararse.

### Copiar la URL y la clave

1. Dentro del proyecto, ve a **Project Settings** (el engranaje abajo a la izquierda).
2. Entra en **API** (en algunas versiones aparece como **Data API**).
3. Copia estos dos valores:
   - **Project URL**: algo como `https://abcdefghijkl.supabase.co`
   - **anon public** (la clave pública, un texto largo que empieza por `eyJ...`)

> ⚠️ **Importante**: usa la clave **anon public**, nunca la `service_role`. La clave `anon` está pensada para ir en el navegador; la seguridad la pone `schema.sql` con RLS.

---

## 3. Ejecutar el archivo SQL (solo `schema.sql`)

1. En el menú lateral de Supabase, entra en **SQL Editor**.
2. Pulsa **New query** (Nueva consulta).
3. Abre con el Bloc de notas (o cualquier editor) el archivo **`schema.sql`** de esta carpeta, selecciona **todo** (Ctrl+A), cópialo y pégalo en el editor de Supabase.
4. Pulsa **Run** (o Ctrl+Enter). Verás algo como *«Success. No rows returned»*.

¡Listo! Ese único archivo crea y deja preparado **todo**:

- Tablas: `profiles`, `media`, `comments`, `favorites`, `reactions`.
- Columnas y mejoras nuevas (descripción, papelera con `deleted_at`, dimensiones, fechas…).
- Funciones y disparadores (nombres visibles, autores, limpieza, papelera con purga automática a los 7 días, contadores de perfil, etc.).
- Seguridad RLS: cada usuario ve la galería, pero **solo puede editar o borrar lo suyo**; los favoritos son privados de cada persona; la papelera solo la ve su dueño; los comentarios los puede borrar su autor o el dueño del recuerdo.
- El bucket de almacenamiento **`fotos`** (privado, 50 MB por archivo) con sus permisos. **No hace falta crearlo a mano.**
- El **tiempo real** activado para las tablas.

Puedes ejecutarlo varias veces sin miedo: es idempotente (no rompe ni duplica nada) y también sirve para actualizar una base antigua.

### ¿Para qué sirven los otros `.sql`?

| Archivo | Qué es |
|---|---|
| **`schema.sql`** | **Instalador completo. Es el único que necesitas ejecutar.** |
| `mejoras.sql` | Módulo con papelera, edición, índices y tiempo real (ya incluido en `schema.sql`). |
| `social.sql` | Módulo con favoritos, reacciones y perfiles (ya incluido en `schema.sql`). |
| `nombres.sql` | Módulo de nombres visibles (ya incluido en `schema.sql`). |
| `perfil.sql` | Módulo de bio y foto de perfil (ya incluido en `schema.sql`). |

Los cuatro módulos sirven solo si algún día quieres actualizar una base creada con la versión antigua sin ejecutar el instalador completo. Si ejecutas `schema.sql`, ya tienes todo.

---

## 4. Pegar la URL y la clave en `app.js`

1. Abre el archivo **`app.js`** con el Bloc de notas.
2. En las **líneas 8 y 9** verás:

   ```js
   const SUPABASE_URL = "https://TU-PROYECTO.supabase.co";
   const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIs...";
   ```

3. Sustituye el texto entre comillas por tu **Project URL** y tu clave **anon public** (sin borrar las comillas ni el punto y coma).
4. Guarda el archivo.

> Si creaste un proyecto nuevo, los dos valores deben ser los de **ese** proyecto; si no, la web intentará entrar en el proyecto antiguo y fallará.
> No hace falta tocar nada más de `app.js`. Opcionalmente: `MAX_MB = 50` (tamaño máximo por archivo) y `PAGE = 30` (cuántos recuerdos se cargan por tanda).

---

## 5. Configurar el inicio de sesión y las direcciones de vuelta

En Supabase, ve a **Authentication** → **URL Configuration**:

- **Site URL**: escribe la dirección donde publicarás la web (por ejemplo `https://mi-galeria.netlify.app`). Si aún no la tienes, pon temporalmente `http://localhost:8080`.
- **Redirect URLs**: añade esa misma dirección y, si vas a probar en tu ordenador, `http://localhost:8080/**`. Estas direcciones se usan al recuperar la contraseña y al confirmar el correo.

### Confirmación por correo (opcional)

Por defecto Supabase pide confirmar el correo al registrarse. Para una galería privada entre familia/amigos tienes dos opciones:

- **Dejarlo activado** (recomendado si quieres verificar correos): cada persona recibe un correo para confirmar su cuenta antes de entrar. El envío gratuito de Supabase tiene límite de correos por hora; para algo serio, configura tu propio SMTP en **Authentication → SMTP Settings** (por ejemplo Gmail, Resend, Brevo…).
- **Desactivarlo** (más cómodo para uso doméstico): **Authentication → Sign In / Providers → Email → Confirm email** y apágalo. Así cualquiera entra nada más registrarse. Para que no entre gente desconocida, no compartas la dirección de la web.

La recuperación de contraseña («¿Olvidaste tu contraseña?») envía un correo con un enlace que devuelve a tu web; por eso es importante tener bien puestas la **Site URL** y las **Redirect URLs**.

---

## 6. Publicar la web (gratis y con HTTPS)

La web son archivos estáticos, así que se publica arrastrando la carpeta. Necesita **HTTPS** para que funcionen la instalación como app (PWA), el service worker, el portapapeles y demás.

**Opción A · Netlify Drop (la más rápida)**

1. Entra en https://app.netlify.com/drop
2. Arrastra la **carpeta** `galeria-random-main` (o el archivo ZIP) a la zona indicada.
3. En segundos tendrás una dirección tipo `https://algo-aleatorio.netlify.app`. Crea una cuenta gratuita para conservarla y, si quieres, cámbiale el nombre en *Site settings → Change site name*.
4. Vuelve a Supabase → **Authentication → URL Configuration** y pon esa dirección en **Site URL** y **Redirect URLs**.

**Opción B · Vercel** (https://vercel.com): crea una cuenta, *Add New → Project*, sube la carpeta o conéctala a un repositorio de GitHub y publica. Luego actualiza las URLs en Supabase.

**Opción C · GitHub Pages**: sube los archivos a un repositorio, ve a *Settings → Pages*, elige la rama `main` y carpeta `/ (root)`. La dirección será `https://tu-usuario.github.io/tu-repo/`. Añádela en Supabase.

**Probar en tu ordenador antes de publicar**

No abras `index.html` haciendo doble clic (`file://`) si quieres probar la PWA. Mejor abre una terminal en la carpeta y ejecuta:

```bash
python3 -m http.server 8080
```

y entra en `http://localhost:8080`. (Sin HTTPS el service worker no se registra en local, pero el resto funciona; en `http://localhost` sí está permitido.)

### Archivos que deben subirse juntos

Todos los de la carpeta, en el mismo nivel:

```
index.html
styles.css
app.js
manifest.json
sw.js
icon.svg
icon-192.png
icon-512.png
apple-touch-icon.png
```

Los archivos `.sql` y esta guía (`GUIA.md`) no hacen falta para que la web funcione, pero puedes subirlos también al repositorio; no contienen secretos y sirven de documentación.

> **¿Actualizaste los archivos y no ves los cambios?** El service worker guarda la app en caché (`galeria-v6`). Tras publicar una versión nueva, recarga la página dos veces o fuerza la recarga (Ctrl+F5) para que se active la caché nueva. La próxima vez que abras la web con conexión se actualizará sola.

---

## 7. Primer uso

1. Abre la web publicada.
2. Pulsa **Crear cuenta**, escribe tu nombre, correo y contraseña.
3. Si la confirmación por correo está activada, abre el enlace del correo; si no, entrarás directamente.
4. La primera vez te pedirá tu nombre para mostrarlo en la galería. Luego podrás cambiarlo (y añadir bio y foto) desde **Mi perfil → Editar**.
5. Sube fotos o videos con **Subir** (o arrástralos a la ventana). Máximo 50 MB por archivo.
6. Comparte la dirección de la web con quien quieras: cada persona crea su propia cuenta y todos veis la misma galería.

### Portada

Al entrar en **Inicio** verás una portada renovada:

- Un título editorial («Todos los recuerdos, en un solo lugar»), el resumen de la galería, un mosaico con las últimas fotos y un sello decorativo.
- Un resumen con cuatro cifras (**Recuerdos, Fotos, Videos y Favoritas**) y las píldoras sociales (**reacciones, comentarios, favoritas y personas**).
- **Momentos del día (Historias)**: círculos con las historias de cada persona (las tuyas llevan un anillo especial y las ya vistas se atenúan).
- **Lo más querido**: una fila de destacados con los recuerdos que más reacciones y comentarios han recibido, ordenados con su puesto (#1, #2…).
- Los botones **Subir fotos o videos** y **Sorpréndeme** (abre un recuerdo al azar), además de los accesos rápidos de la barra superior (aleatorio, actualizar, subir y perfil).

### Historias

Toca el círculo de una persona en **Momentos del día** para ver sus fotos y videos a pantalla completa:

- Arriba hay **barras de progreso** (una por recuerdo) y el nombre de la persona; las historias nuevas se marcan como vistas al pasar por ellas.
- Avanza o retrocede con los botones laterales, las flechas ← → del teclado, deslizando el dedo o tocando los lados de la pantalla.
- **Pausa / reanudar** con el botón superior o la barra espaciadora.
- Si hay videos, suenan con el volumen activado por defecto; el botón de altavoz (o la tecla `M`) silencia y vuelve a activar el sonido. La preferencia se recuerda en tu navegador.
- **Reacciona** con un emoji o **responde con un comentario** sin salir de la historia: se publica como comentario en ese recuerdo.
- **Ver completa** abre la historia actual en el visor, con todos sus detalles.
- Cierra con la ✕ o con `Esc`.

### Visor

Toca cualquier recuerdo para abrirlo en el visor. Ahí puedes:

- **Moverte** con las flechas ← →, los botones laterales o deslizando en móvil.
- Los **videos se reproducen con sonido**; si el navegador bloquea la reproducción automática con audio, se inician silenciados y se activan al primer toque o clic.
- Lanzar el **pase de diapositivas** (botón ▶ o barra espaciadora), con barra de progreso y avance automático cada ~4 segundos.
- Abrir **otro recuerdo al azar** (botón del dado o `R`).
- Activar **pantalla completa** (botón o `F`).
- **Compartir** (en dispositivos compatibles) o **copiar el enlace directo** del recuerdo (`...#media=...`), que al abrirse lleva directamente a ese recuerdo.
- **Descargar**, marcar como **favorito**, **editar la descripción**, **reaccionar** con emojis, **comentar** y **mover a la papelera**.
- Consultar la lista de **atajos de teclado** con el botón de teclado o la tecla `?`.

### Selección múltiple y acciones en lote

Puedes seleccionar varios recuerdos a la vez de tres formas: con el botón de **seleccionar** (icono de casilla en la barra de herramientas), con la tecla `S`, o **manteniendo pulsado** un recuerdo en pantalla táctil.

- Toca los recuerdos para marcarlos (no se abre el visor mientras seleccionas).
- Con **Seleccionar todo** (o `Ctrl+A` / `Cmd+A`) marcas todos los visibles y con **Quitar todo** los desmarcas.
- La barra inferior muestra acciones en lote: **favoritas** (añadir las que falten o quitar todas), **descargar** y **mover a papelera**.
- Solo se modifican o borran tus propios recuerdos; si seleccionas recuerdos de otras personas, se omiten y se avisa.
- En la **Papelera**, la selección múltiple permite **restaurar** o **eliminar para siempre** varios a la vez.
- Sal con la ✕ de la barra, con `Esc` o desmarcando todo y cerrando el modo.

### Papelera con cuenta atrás

Lo que borras va a tu **Papelera** (solo tú la ves). Cada recuerdo muestra una etiqueta con los días que le quedan (**Quedan 6 días**, **Queda 1 día**…) y se resalta en rojo cuando falta poco. Puedes **Restaurar** o **Eliminar para siempre** desde cada recuerdo o en lote. Lo que lleve más de 7 días se elimina automáticamente la próxima vez que entres.

### Perfil y orden «Más populares»

- **Mi perfil** muestra estadísticas: recuerdos, fotos, videos, favoritas, reacciones recibidas y comentarios recibidos. En el perfil de otra persona se muestran sus recuerdos, fotos, videos, reacciones y comentarios recibidos (sus favoritas son privadas y no se enseñan).
- En la barra de herramientas, el selector de orden incluye **Más recientes** (por defecto), **Más antiguos**, **Más reaccionados**, **Más comentados**, **Más populares** (suma de reacciones y comentarios) y **Sorpréndeme** (orden aleatorio), además de los filtros **Todo / Fotos / Videos** y la búsqueda por descripción o persona.
- Pulsa `/` o `Ctrl+K` para ir directamente al buscador; `Esc` limpia la búsqueda.

### Instalar la app y uso sin conexión

- En la barra lateral (o en el menú ☰ del móvil) tienes **Instalar app**. Si el navegador ofrece la instalación nativa, la lanza; si no, muestra una ayuda con los pasos para Android, ordenador e iPhone/iPad.
- La app funciona como PWA: guarda la interfaz en caché para abrirse aunque falle la conexión. Si te quedas **sin conexión**, verás un aviso **«Sin conexión»** en la barra superior y un aviso emergente; al volver la conexión se oculta y se muestra «Conexión restablecida». Las acciones que necesiten internet (subir, comentar, etc.) pueden fallar hasta que vuelvas a estar en línea.

### Atajos de teclado

Pulsa `?` en cualquier momento (o el botón de teclado de la barra lateral / visor) para ver la lista:

| Tecla | Acción |
|---|---|
| `/` o `Ctrl K` | Buscar recuerdos |
| `S` | Activar o salir de selección múltiple |
| `R` | Sorpréndeme: abrir un recuerdo al azar |
| `?` | Ver la lista de atajos |
| `Esc` | Cerrar visor, historias, menú o selección |
| `←` `→` | Visor e historias: anterior y siguiente |
| `Espacio` | Visor: pase de diapositivas · Historias: pausar |
| `F` | Visor: pantalla completa |
| `M` | Historias: activar o silenciar sonido |

### Otros consejos

- **Favoritas** son privadas de cada usuario; **reacciones** y **comentarios** los ve todo el mundo.
- En **Apariencia** hay 18 temas (el de por defecto es *Crepúsculo*).
- El **botón de actualizar** (flecha circular arriba) recarga los datos si alguien acaba de subir algo y no aparece; además hay actualización en vivo automática.
- **Móvil (iPhone, Android, tabletas)**: la web está adaptada a pantallas con notch/Dynamic Island y barra de inicio (usa las áreas seguras de iOS/Android en modo instalado y en el navegador), bloquea el zoom táctil de la página (pellizco y doble toque) y mantiene los campos a 16 px para que iOS no haga zoom al escribir. En horizontal el visor se coloca en paralelo (foto/video a la izquierda y datos a la derecha) y la barra superior se compacta.

---

## 8. Si algo falla

| Problema | Solución |
|---|---|
| «No se pudo conectar con Supabase» o la web no carga datos | Revisa que en `app.js` (líneas 8–9) estén bien tu URL y tu clave `anon`, sin espacios y entre comillas. Comprueba que ejecutaste `schema.sql`. |
| Aviso «Base de datos antigua…» | Tu proyecto tiene el esquema viejo: ejecuta `schema.sql` completo en el SQL Editor. |
| Al subir: «Bucket not found» o error de permisos | Vuelve a ejecutar `schema.sql` entero (crea el bucket `fotos` y sus políticas). No crees el bucket a mano con otro nombre. |
| Error «new row violates row-level security policy» | El `schema.sql` no se ejecutó hasta el final o quedó una versión antigua: vuelve a ejecutarlo completo. |
| No llegan los correos de confirmación o de recuperar contraseña | Supabase gratuito limita los correos. Mira en spam, espera unos minutos o configura un SMTP propio. Como alternativa, desactiva *Confirm email*. |
| El enlace de recuperar contraseña lleva a `localhost` o da error | Añade la dirección publicada en **Authentication → URL Configuration → Site URL** y **Redirect URLs**. |
| Los comentarios/reacciones no aparecen en vivo | Ejecuta `schema.sql` otra vez (activa Realtime) y recarga con Ctrl+F5. |
| No aparece «Instalar app» o no sale el aviso del navegador | Debe estar publicada con HTTPS y estar presentes `manifest.json`, `sw.js` y los iconos. Pulsa **Instalar app**: si el navegador no ofrece instalación nativa, se abre la ayuda con los pasos manuales. Si acabas de publicar, recarga dos veces. |
| Tras publicar cambios sigo viendo la versión anterior | El service worker mantiene la caché `galeria-v6`. Recarga dos veces o pulsa Ctrl+F5; si hace falta, borra los datos del sitio en el navegador. |
| Quiero empezar de cero con las fotos | En Supabase → **Storage** borra los archivos del bucket `fotos` y en **Table Editor** vacía las tablas `media`, `comments`, `reactions`, `favorites` (no borres `profiles` ni usuarios si no quieres). |
| Quiero borrar todos los usuarios | En Supabase → **Authentication → Users**. |

---

## 9. Notas de seguridad

- La web es **privada para usuarios registrados**: nadie sin sesión puede ver la base de datos ni los archivos. Cualquier persona con cuenta **sí ve toda la galería**; por eso no compartas el enlace con desconocidos.
- La clave `anon` puede verse en el navegador; es normal. La seguridad real está en las políticas RLS de `schema.sql`.
- Nunca pongas la clave `service_role` en `app.js` ni en ningún archivo público.
- El bucket `fotos` es privado: las imágenes se sirven con enlaces firmados temporales generados por la propia web.
- Las historias vistas y la preferencia de sonido de las historias se guardan solo en tu navegador (`localStorage`); no son datos de la base de datos.
