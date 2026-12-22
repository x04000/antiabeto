# AntiAbeto

[English](README.en.md) · **Español**

**Esta Navidad, regala estupideces.**

Una persona crea su árbol, comparte el enlace y sus amigos le regalan cosas absurdas de un catálogo de 60 estupideces, cada una con su postal. El día elegido se abren los regalos y se descubre quién ha regalado qué. Al final se puede generar un balance en formato historia de Instagram (1080 x 1920).

La web está en 13 idiomas (español por defecto) y tiene cinco temas de árbol: clásico, dorado, caótico, michi y gótico.

Desarrollada por x04000. Si te ha hecho gracia, puedes invitarla a un café en [Ko-fi](https://ko-fi.com/x04000).

---

## Índice

1. [Arquitectura](#arquitectura)
2. [Puesta en marcha en local](#puesta-en-marcha-en-local)
3. [Variables de entorno: públicas y privadas](#variables-de-entorno-públicas-y-privadas)
4. [Instalación guiada (`npm run setup`)](#instalación-guiada-npm-run-setup)
5. [Supabase: base de datos y Edge Functions](#supabase-base-de-datos-y-edge-functions)
6. [GitHub Pages: publicar la web](#github-pages-publicar-la-web)
7. [VITE_BASE_PATH y dominio propio](#vite_base_path-y-dominio-propio)
8. [Actualizar y volver a desplegar](#actualizar-y-volver-a-desplegar)
9. [Modelo de seguridad](#modelo-de-seguridad)
10. [Moderación y privacidad](#moderación-y-privacidad)
11. [Compartir, SEO y previews por árbol](#compartir-seo-y-previews-por-árbol)
12. [Idiomas](#idiomas)
13. [Apoyo con Ko-fi](#apoyo-con-ko-fi)
14. [Ampliar el catálogo](#ampliar-el-catálogo)
15. [Pruebas y qué se ha verificado](#pruebas-y-qué-se-ha-verificado)
16. [Estructura del proyecto](#estructura-del-proyecto)

---

## Arquitectura

| Pieza | Qué hace |
|---|---|
| **GitHub Pages** | Sirve los archivos estáticos (HTML, CSS, JS). No ejecuta nada en el servidor. |
| **GitHub Actions** | En cada push a `main`: instala, comprueba tipos, pasa los tests, compila, verifica `dist/` y publica. |
| **React + Vite + TypeScript** | La aplicación. Rutas con `HashRouter` (`/#/a/andrea-xyz123`), así las recargas funcionan sin reglas de servidor. |
| **Tailwind + shadcn/ui + Lucide** | Interfaz. Los componentes de shadcn están reestilizados con la identidad de AntiAbeto. |
| **i18n propio (`src/i18n/`)** | 13 idiomas sin librerías externas. El español va en el bundle principal; cada idioma más es un archivo aparte que se descarga solo si se elige. |
| **Supabase Postgres** | Árboles y regalos. RLS activado en todas las tablas; el navegador no puede leerlas ni escribirlas directamente. |
| **Supabase Edge Functions** | Toda la lógica que toca datos: crear árbol, enviar regalo, datos públicos, panel privado. |

El catálogo de regalos es estático (`supabase/functions/_shared/catalog.ts`) y lo comparten el frontend y las Edge Functions. Cuando alguien envía un regalo, la función guarda una copia del nombre, la descripción y la categoría, así que cambiar el catálogo no altera los regalos ya enviados.

No hay servidor propio, ni Express, ni Next.js, ni endpoints dentro de Vite.

---

## Puesta en marcha en local

Requisitos: Node.js 22 o superior y npm.

```bash
npm install
npm run dev
```

Abre `http://localhost:5173/`. Sin variables de Supabase, `npm run dev` arranca en **modo demo**:

- Hay una franja amarilla arriba que lo indica. Nada se publica.
- Los datos se guardan solo en `localStorage` de tu navegador, con una clave propia (`antiabeto:demo:v1`) que nunca se mezcla con producción.
- Incluye el árbol de ejemplo de **Andrea** con 14 regalos (`/#/a/andrea-demo`). Su panel privado está en `/#/admin/andrea-demo?k=demo-llave-privada-de-andrea-2026`.
- El botón **Reiniciar demo** borra lo que hayas creado y restaura el ejemplo.
- El modo demo reproduce las mismas reglas que el backend real (moderación, firma obligatoria, fecha de apertura, etc.).

Otros comandos:

| Comando | Para qué |
|---|---|
| `npm run check` | Comprobación de tipos + tests unitarios (lo mismo que ejecuta el workflow). |
| `npm run build` | Compilación de producción en `dist/`. |
| `npm run build:pages-local` | Compila como si fuera `https://usuario.github.io/antiabeto/`. |
| `npm run preview` | Sirve `dist/` en local para probar la compilación. |
| `npm run verify:dist` | Revisa `dist/`: archivos obligatorios, rutas bajo la base correcta y que no haya claves privadas. |

Para conectar tu entorno local a un Supabase real, copia `.env.example` a `.env.local` y rellena las dos variables públicas.

---

## Variables de entorno: públicas y privadas

Esta es la distinción más importante del proyecto.

### Públicas (frontend)

Todo lo que empieza por `VITE_` **acaba dentro del JavaScript publicado** y cualquiera puede leerlo. Por eso aquí solo van valores pensados para ser públicos.

| Variable | Obligatoria | Valor |
|---|---|---|
| `VITE_SUPABASE_URL` | Sí (producción) | `https://<ref>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Sí (producción)* | La clave **pública**. Puede ser la *publishable* nueva (`sb_publishable_...`) o la *anon* clásica (`eyJ...`). |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Alternativa* | Mismo uso, por si prefieres el nombre nuevo. Si existen las dos, gana `VITE_SUPABASE_ANON_KEY`. |
| `VITE_BASE_PATH` | No | Ruta base. Ver [VITE_BASE_PATH](#vite_base_path-y-dominio-propio). |
| `VITE_SITE_URL` | No | URL pública para canonical, Open Graph y sitemap. En Actions se calcula sola. |
| `VITE_DEMO_MODE` | No | `true` para publicar una versión de demostración sin Supabase. |
| `VITE_SHARE_PREVIEW_URL` | No | Hook opcional para previews por árbol (desactivado). |

\* Una de las dos.

Dónde está la clave pública: panel de Supabase, **Project Settings → API Keys**. Usa la *Publishable key* (o la *anon public* en la pestaña de claves legacy).

### Privadas (solo en Supabase)

| Secreto | Dónde vive | Para qué |
|---|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` / clave secreta | Lo inyecta Supabase en las Edge Functions | Acceso de administración a la base de datos. **Nunca** en el frontend, ni en GitHub, ni en `.env` del proyecto web. |
| `RATE_LIMIT_PEPPER` | `supabase secrets set` | Cifrar (HMAC) las IPs para limitar el spam sin guardarlas. |
| `ALLOWED_ORIGINS` | `supabase secrets set` | Orígenes permitidos por CORS. |

Dos cerrojos impiden publicar una clave privada por error:

1. **El build se detiene** si alguna variable `VITE_` contiene una clave `sb_secret_...` o un JWT con rol `service_role`.
2. **La app se niega a usarla** en tiempo de ejecución y muestra un aviso para rotarla.

Además, `npm run verify:dist` busca restos de claves privadas en `dist/` y el workflow lo ejecuta antes de publicar.

Los archivos `.env`, `.env.local` y `supabase/functions/.env` están en `.gitignore`. Solo se suben los `.env.example`, sin valores reales.

---

## Instalación guiada (`npm run setup`)

Si quieres montar tu propia copia sin seguir los pasos de abajo uno a uno:

```bash
npm install
npm run setup
```

El asistente te va preguntando y ejecuta lo que hace falta:

1. Comprueba Node (20 o más nuevo), las dependencias y git.
2. Inicia sesión en la CLI de Supabase si hace falta (abre el navegador).
3. Te deja elegir el proyecto de una lista, o pegar su ref o su URL.
4. Enlaza el proyecto y aplica las migraciones (`supabase link` + `supabase db push --remote`). Pide la contraseña de la base de datos sin mostrarla y se la pasa a la CLI por una variable de entorno, no en la línea de comandos.
5. Lee la clave **pública** del proyecto (publishable o anon). Si alguien pega una clave secreta, la rechaza.
6. Pregunta la URL donde vivirá la web y calcula `ALLOWED_ORIGINS` (ese origen más `localhost:5173` y `localhost:4173`).
7. Guarda los secretos en Supabase: `ALLOWED_ORIGINS` y un `RATE_LIMIT_PEPPER` aleatorio. Si ya existe, te pregunta si lo mantiene. Pasa por un archivo temporal fuera del repositorio que se borra en cuanto termina.
8. Despliega las cuatro Edge Functions (`--use-api`, sin Docker).
9. Llama a `public-tree` con la clave pública para comprobar que todo responde.
10. Escribe la URL y la clave pública en `.env.local`. Conserva el resto de líneas y deja una copia del archivo anterior.
11. Con la [CLI de GitHub](https://cli.github.com) (`gh`) y sesión iniciada, guarda las variables públicas del repositorio y activa Pages con Actions. Sin ella, te muestra los pasos y los valores exactos para hacerlo a mano.

Cada paso se puede saltar, y si uno falla puedes reintentarlo, saltarlo o salir. Se puede ejecutar varias veces sin romper nada: las migraciones solo aplican las que falten.

- `npm run setup -- --dry-run` enseña los comandos sin ejecutar ni escribir nada.
- `npm run setup -- --lang=en` lo pone en inglés (por defecto sigue el idioma del sistema).

Nunca pide, muestra ni guarda la clave secreta ni la `service_role`. No hace commits ni push: subir el código a GitHub lo decides tú.

## Supabase: base de datos y Edge Functions

### 1. Crear el proyecto

1. Entra en [supabase.com](https://supabase.com) y crea un proyecto (el plan gratuito basta).
2. Apunta el **Project ref** (está en la URL del panel: `https://supabase.com/dashboard/project/<ref>`).

### 2. Instalar y enlazar la CLI

No hace falta instalarla de forma global:

```bash
npx supabase login
npx supabase link --project-ref <ref>
```

### 3. Ejecutar las migraciones

```bash
npx supabase db push --remote
```

`--remote` es obligatorio: sin él, la CLI intenta aplicar la migración a una base local en Docker. Te pedirá la contraseña de la base de datos (se cambia en **Project Settings → Database**).

Esto aplica, en orden, las migraciones de `supabase/migrations/`. La primera, `20261221000000_antiabeto_init.sql`, crea:

- Tablas `trees`, `gifts` y `rate_limit_hits`, con restricciones (formato del slug, hash de 64 caracteres, longitud del mensaje, firma obligatoria si no es anónimo...).
- Índices.
- **RLS activado en las tres tablas**, permisos retirados a `anon` y `authenticated`, y políticas que deniegan todo a esos roles.
- Funciones `public_tree_summary`, `popular_gifts` y `rate_limit_hit`, ejecutables solo por `service_role`.

Las siguientes:

- `20261221000001_service_role_grants.sql`: da a `service_role` permisos sobre las tablas. Los proyectos nuevos de Supabase ya no los dan solos, y sin ellos las funciones responden 500.
- `20261221000002_michi_and_owner_access.sql`: añade el tema `michi`, la columna `owner_password_hash` (contraseña opcional) y la tabla `owner_sessions` (sesiones abiertas con contraseña), con RLS y sin permisos para `anon` ni `authenticated`.
- `20261222000000_gothic_theme.sql`: añade el tema `gotico` a la restricción de temas válidos.

Si ya tenías el proyecto desplegado, vuelve a ejecutar `npx supabase db push --remote`: solo aplica las que falten. Después vuelve a desplegar las funciones (paso 5).

Si prefieres no usar la CLI, puedes pegar el contenido de cada archivo en **SQL Editor**, en orden, y ejecutarlo.

### 4. Configurar los secretos

```bash
cp supabase/functions/.env.example supabase/functions/.env
# Edita supabase/functions/.env:
#   ALLOWED_ORIGINS=https://tu-usuario.github.io,http://localhost:5173
#   RATE_LIMIT_PEPPER=<el resultado de: openssl rand -hex 32>
npx supabase secrets set --env-file supabase/functions/.env
```

- `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` ya están disponibles dentro de las funciones desplegadas; no hay que definirlas. Si tu proyecto solo tiene claves nuevas, puedes definir `SB_SECRET_KEY` con la clave secreta y las funciones la usarán.
- `ALLOWED_ORIGINS` es el origen (sin ruta): `https://tu-usuario.github.io`, no `https://tu-usuario.github.io/antiabeto/`. Si no se define, se acepta cualquier origen. CORS no es la barrera de seguridad aquí (no hay cookies); lo son el token, las validaciones de las funciones y RLS.
- Sin `RATE_LIMIT_PEPPER` las funciones siguen funcionando, pero los límites anti-spam se reinician cada vez que arranca una instancia.

### 5. Desplegar las Edge Functions

```bash
npx supabase functions deploy --use-api
```

Sin nombre, despliega las cuatro funciones (`create-tree`, `public-tree`, `send-gift`, `owner`). `--use-api` empaqueta en los servidores de Supabase, así no necesitas Docker. Para desplegar solo una: `npx supabase functions deploy send-gift --use-api`.

`supabase/config.toml` ya indica `verify_jwt = false` para las cuatro. Es necesario porque la clave *publishable* nueva no es un JWT. Las funciones hacen sus propias comprobaciones. Si despliegas desde otro sitio que no lea `config.toml`, añade `--no-verify-jwt`.

| Función | Acciones |
|---|---|
| `create-tree` | Crea el árbol, genera la llave del propietario (25 caracteres, 125 bits aleatorios) y guarda solo su hash SHA-256. Devuelve la llave una única vez. |
| `public-tree` | Datos públicos del árbol (nombre, tema, contador, si está abierto), comprobación de slug libre y regalos más populares. Nunca devuelve postales ni remitentes. |
| `send-gift` | Valida, modera y guarda el regalo con la copia del catálogo. |
| `owner` | Panel privado: `dashboard`, `update`, `delete-gift`, `delete-tree`, `set-password`, `rotate-key`, `logout`, y `login` (contraseña a cambio de una sesión). Comprueba la llave o la sesión en **cada** llamada. Antes de la fecha de apertura solo devuelve cantidades y categorías. |

### 6. Comprobar que responde

Con la URL y la clave pública de tu proyecto:

```bash
curl -s -X POST "https://<ref>.supabase.co/functions/v1/public-tree" \
  -H "apikey: <clave-publica>" -H "Authorization: Bearer <clave-publica>" \
  -H "Content-Type: application/json" \
  -d '{"action":"check-slug","slug":"andrea-prueba"}'
```

Debe responder `{"available":true,"reason":null}` (o `false` con el motivo si ya existe).

---

## GitHub Pages: publicar la web

### 1. Crear el repositorio y subir el código

```bash
git init
git add .
git commit -m "AntiAbeto"
git branch -M main
git remote add origin https://github.com/<tu-usuario>/antiabeto.git
git push -u origin main
```

### 2. Activar Pages con GitHub Actions

En el repositorio: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

### 3. Configurar las variables públicas

**Settings → Secrets and variables → Actions → pestaña Variables → New repository variable**:

| Nombre | Valor |
|---|---|
| `VITE_SUPABASE_URL` | `https://<ref>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Tu clave pública (`sb_publishable_...` o `eyJ...`) |

Se usan **Variables** y no *Secrets* a propósito: son valores públicos que van a acabar en el JavaScript igualmente. No añadas aquí ninguna clave privada (el build se detendría).

Opcionales: `VITE_BASE_PATH`, `VITE_SITE_URL`, `VITE_DEMO_MODE`, `VITE_SHARE_PREVIEW_URL`.

### 4. Publicar

Haz push a `main` (o lanza el workflow a mano desde la pestaña **Actions → Deploy to GitHub Pages → Run workflow**). Al terminar, la web está en:

```
https://<tu-usuario>.github.io/antiabeto/
```

Si no configuras Supabase, la web publicada muestra un error de configuración claro en las páginas que necesitan guardar datos y no finge que guarda nada. Si quieres publicar a propósito una demo sin backend, define la variable `VITE_DEMO_MODE=true`.

### Qué hace el workflow (`.github/workflows/deploy.yml`)

1. Se ejecuta con cada push a `main` (y a mano).
2. `npm ci`.
3. `npm run check`: tipos y tests.
4. `npm run build` con las variables públicas.
5. `npm run verify:dist`: archivos obligatorios, rutas correctas y ausencia de claves privadas.
6. Sube `dist/` con `actions/upload-pages-artifact` y despliega con `actions/deploy-pages`.

Permisos mínimos (`contents: read`, `pages: write`, `id-token: write`) y concurrencia en el grupo `pages`. Si cualquier paso falla, no se publica nada.

---

## VITE_BASE_PATH y dominio propio

La app no asume que vive en `/`. La ruta base se decide así (en `vite.config.ts`):

1. Si `VITE_BASE_PATH` tiene valor, se usa (se normaliza a `/algo/`).
2. Si no, y se está compilando en GitHub Actions, se usa `/<nombre-del-repo>/`. Si el repo se llama `<usuario>.github.io`, se usa `/`.
3. Si no, `/`.

Todos los recursos (JS, CSS, fuentes, favicon, imagen OG) se resuelven con esa base y con `import.meta.env.BASE_URL`, así que funcionan igual en `/antiabeto/` que en la raíz.

### Dominio propio

1. Crea `public/CNAME` con tu dominio (por ejemplo `antiabeto.example.com`).
2. Define las variables `VITE_BASE_PATH=/` y `VITE_SITE_URL=https://antiabeto.example.com/`.
3. Configura el dominio en **Settings → Pages → Custom domain** y en tu proveedor DNS.
4. Añade el dominio a `ALLOWED_ORIGINS` en Supabase.

---

## Actualizar y volver a desplegar

- **Cambios en la web**: haz push a `main`. El workflow publica solo. No hay que tocar código para desplegar.
- **Cambios en la base de datos**: crea una nueva migración en `supabase/migrations/` y ejecuta `npx supabase db push --remote`.
- **Cambios en las funciones o en el catálogo**: vuelve a ejecutar `npx supabase functions deploy --use-api`. El catálogo vive en `_shared/`, así que si añades regalos hay que desplegar **la web y las funciones** (sobre todo `send-gift`, que valida que el regalo existe).
- **Cambiar un secreto**: `npx supabase secrets set NOMBRE=valor`.

---

## Modelo de seguridad

- **Nadie habla con las tablas desde el navegador.** RLS está activado en todas las tablas, `anon` y `authenticated` no tienen permisos y las políticas deniegan todo. Aunque alguien volviera a dar permisos por error, las políticas seguirían ocultando las filas (se ha probado, ver más abajo).
- **Toda escritura y lectura pasa por Edge Functions**, que usan la clave de servicio guardada en Supabase.
- **Llave del propietario**: 25 caracteres Crockford base32 (125 bits aleatorios), mostrada como `XXXXX-XXXXX-XXXXX-XXXXX-XXXXX` para que se pueda copiar a mano. Al comprobarla se ignoran mayúsculas, espacios y guiones, y O/I/L se leen como 0/1. En la base de datos solo se guarda su hash SHA-256 y se compara en tiempo constante. Se devuelve una única vez al crear el árbol (y al generar una nueva). Viaja en el cuerpo de una petición POST, nunca en la URL de una llamada a la API, y las funciones no registran cuerpos de petición. Los árboles creados antes de este formato conservan su token largo y siguen funcionando.
- **Recuperar el acceso**: en **Entrar a mi AntiAbeto** (`/#/entrar`) se escribe la dirección del árbol y la llave o la contraseña. La llave se puede copiar o descargar como tarjeta PNG con un QR al panel; la tarjeta se dibuja en el navegador y la llave no sale de él para generarla. No hay recuperación por correo: no se guardan correos ni teléfonos.
- **Contraseña opcional**: PBKDF2-SHA256 con 600.000 iteraciones y sal aleatoria por árbol (unos 70 ms por intento en Deno). Mínimo 10 caracteres. Al entrar con ella, `owner` devuelve una sesión aleatoria de 32 bytes, de la que solo se guarda el hash (tabla `owner_sessions`, caduca al año, máximo 20 por árbol). Cambiar o quitar la contraseña cierra las demás sesiones. Los inicios de sesión fallidos se limitan por IP (10 cada 15 minutos) y por árbol (25 por hora).
- **Llave nueva**: desde el panel se puede generar otra llave; la anterior, su enlace y sus tarjetas dejan de funcionar al momento.
- **El enlace privado** lleva el token en la parte `#` de la URL (`/#/admin/slug?k=...`). Los navegadores no envían el fragmento `#` a ningún servidor. Al abrirlo, la app guarda el token en el navegador y lo borra de la barra de direcciones.
- **Fecha de apertura**: la decide el reloj de la base de datos (`now()` en `public_tree_summary` y en la función `owner`), no el del dispositivo. Antes de esa fecha, `owner` no devuelve postales, remitentes ni el regalo más repetido.
- **Fuerza bruta de llaves**: los intentos fallidos se limitan por IP (30 cada 10 minutos), sobre un espacio de 2^125 llaves.
- **XSS**: React escapa todo el texto. No se usa `dangerouslySetInnerHTML` con contenido de usuarios. Los textos se normalizan y se eliminan caracteres de control e invisibles.

---

## Moderación y privacidad

Las postales pasan por `supabase/functions/_shared/moderation.ts` en el servidor (y en el navegador para avisar mientras se escribe):

- **Amenazas** e incitación a hacerse daño.
- **Datos personales**: correos, teléfonos, DNI/NIE, IBAN, enlaces y dominios.
- **Insultos discriminatorios** y **acoso grave**.
- Detecta trucos habituales (`s u i c i d a t e`, `subn0rmal`, letras repetidas, tildes).

Es un filtro de palabras pensado para textos en español (con algún caso en inglés): bloquea lo evidente, no lo entiende todo, y en otros idiomas detecta sobre todo datos personales. Por eso el propietario puede borrar cualquier postal desde su panel. Todas las sugerencias del catálogo, en los 13 idiomas, pasan el filtro (hay un test que lo comprueba).

Anti-spam: campo trampa oculto, tiempo mínimo de escritura, límites por IP y por árbol, detección de postales duplicadas y máximo de 500 regalos por árbol.

Datos mínimos: no se pide correo, teléfono, contraseña ni registro. El remitente firma con el alias que quiera. Las IPs solo se guardan cifradas (HMAC) y se borran en menos de 24 horas. Las páginas `/#/privacidad` y `/#/condiciones` explican todo esto. **Antes de publicar, completa en `src/pages/Legal.tsx` los datos del responsable y un contacto**: están marcados en amarillo como pendientes.

---

## Compartir, SEO y previews por árbol

Implementado:

- Compartir por WhatsApp, copiar enlace y Web Share API (el botón solo aparece si el navegador lo admite).
- Compartir en Instagram. Instagram no permite publicar enlaces desde otra web, así que el botón copia el enlace y prepara una imagen para la historia (1080 x 1920, con el árbol, el número de regalos y la dirección). En el móvil se comparte con el menú del sistema; en el ordenador se descarga. Después se añade el sticker «Enlace» de Instagram y se pega.
- Título, descripción, `canonical`, Open Graph y Twitter Card generales en `index.html`, con imagen `og-image.png` (1200 x 630).
- `favicon.svg`, `apple-touch-icon.png`, `robots.txt` y `sitemap.xml` (estos dos se generan en el build con la URL real).
- Imagen del balance (1080 x 1920) e imágenes de cada postal, generadas en el navegador con canvas.

**Limitación**: GitHub Pages sirve un único `index.html` estático. Además, todo lo que va después de `#` no llega al servidor. Por eso **todos los enlaces compartidos muestran la misma vista previa general**; no existen previews de Open Graph distintas para cada árbol.

**Hook preparado (opcional, desactivado)**: si defines `VITE_SHARE_PREVIEW_URL` (por ejemplo `https://preview.tudominio.com/a/`), los botones de compartir usarán `https://preview.tudominio.com/a/<slug>` en lugar del enlace con `#`. Ese servicio externo (un Cloudflare Worker o similar) tendría que:

1. Llamar a la función `public-tree` con el slug para obtener nombre y contador.
2. Responder a los bots de vista previa con un HTML que contenga las etiquetas `og:*` de ese árbol.
3. Redirigir a las personas a `https://<tu-web>/#/a/<slug>`.

Ese servicio no está incluido. Las Edge Functions de Supabase no sirven HTML en su dominio por defecto, por eso se plantea como un servicio aparte. Sin la variable, todo funciona igual con los enlaces normales.

---

## Idiomas

Español (por defecto), inglés, francés, alemán, italiano, portugués (Brasil), catalán, gallego, euskera, ruso, japonés, chino simplificado y coreano.

- **Cómo se elige**: con el selector del menú superior (icono de traducción). La elección se guarda en el navegador (`antiabeto:lang`). No se detecta el idioma del navegador: quien entra ve español hasta que cambia.
- **Qué se traduce**: toda la interfaz, el catálogo completo (nombres, descripciones, sugerencias de postal y las inscripciones de trofeos y medallas), los errores que devuelve el servidor (se traducen por código), las páginas legales y las imágenes generadas (balance, postales y tarjeta de la llave).
- **Qué no se traduce**: lo que escriben las personas (postales, firmas, nombres de árbol). Los regalos ya enviados guardan en la base de datos una copia en español; la web la muestra en el idioma del lector si el regalo sigue en el catálogo.
- **Tipografía**: Bricolage Grotesque no tiene cirílico, así que el ruso usa Oswald para los titulares. Japonés, chino y coreano usan las fuentes del sistema, con cortes de línea adaptados: los titulares en japonés se parten por frases y el coreano se parte siempre entre palabras.
- **Revisión pendiente**: las traducciones no las ha revisado una persona nativa. La de euskera es la que más lo necesita.

### Añadir un idioma

1. Añade el código a `LOCALES`, `LOCALE_NAMES` e `INTL_TAG` en `src/i18n/locales.ts`.
2. Copia `src/i18n/locales/en.ts` como `src/i18n/locales/<código>.ts` y traduce. El tipo `Messages` (sacado de `src/i18n/es.ts`) obliga a tener exactamente las mismas claves.
3. Registra el cargador en `src/i18n/index.tsx`.
4. Ejecuta `npm run check`: los tests comprueban que están los 60 regalos con sus tres sugerencias, todas las categorías, estilos, temas y códigos de error, y que no hay rayas largas.

---

## Apoyo con Ko-fi

La cabecera (icono de taza, con el texto «Ko-fi» a partir de tablets) y el pie de página enlazan a [ko-fi.com/x04000](https://ko-fi.com/x04000), y hay una página propia, `/#/cafe`, que explica que es voluntario y que no desbloquea nada. El pago lo gestiona Ko-fi: la web no recibe ni guarda datos de pago. La URL está en `src/lib/config.ts` (`KOFI_URL`).

---

## Ampliar el catálogo

Edita `supabase/functions/_shared/catalog.ts` y añade un objeto a `GIFTS`:

```ts
{
  id: "taza-sin-asa",              // único, en minúsculas y con guiones
  name: "Una taza sin asa",
  description: "Para que aprendas a sostener las cosas con cariño.",
  category: "objetos",
  suggestions: ["{nombre}, agárrala fuerte, como a tus excusas."],
  art: { kind: "object", glyph: "glass", hue: "berry" },
  special: false,                  // true = "Edición especial"
}
```

`{nombre}` se sustituye por el nombre del árbol. Añade también la traducción del regalo en `src/i18n/es.ts` y en cada archivo de `src/i18n/locales/` (los tests fallan si falta en algún idioma). Las ilustraciones combinan un tipo de soporte (`kind`: objeto, trofeo, medalla, placa, kit, poción, bola, billete, diploma, banda) con uno de los glifos SVG de `src/components/art/Glyphs.tsx`; también puedes dibujar un glifo nuevo allí. Ejecuta `npm test`: comprueba IDs únicos, glifos existentes, longitud de las sugerencias y que pasan la moderación.

Después, despliega la web y la función `send-gift`.

---

## Pruebas y qué se ha verificado

Tests automáticos (`npm test`, Vitest, 90 tests):

- Catálogo: 60 regalos, IDs únicos, mínimo 8 por categoría, glifos existentes, sugerencias de 300 caracteres o menos y que pasan la moderación, sin rayas largas.
- Moderación: casos que deben pasar y casos de amenazas, datos personales, discriminación y acoso.
- Validación de slugs y limpieza de textos.
- Estadísticas y diagnósticos del balance.
- Flujo completo contra el backend de demostración: crear, regalar, firma obligatoria, moderación, envío demasiado rápido, token incorrecto, regalos ocultos antes de la apertura, abrir, borrar regalo, borrar árbol.
- Idiomas: los 13 cargan, ninguno es un archivo provisional, todos tienen los 60 regalos con tres sugerencias (y `{nombre}` donde lo tiene el español), todas las categorías, estilos, temas y códigos de error, sus sugerencias pasan la moderación y caben en una postal, y ninguno usa rayas largas.
- Acceso: formato y unicidad de las llaves, tolerancia a mayúsculas, espacios y letras parecidas, hash de contraseña con sal, contraseñas obvias rechazadas, entrar con llave o contraseña, sesiones que no abren otros árboles, llave nueva que invalida la anterior, cambio de contraseña que cierra sesiones, cerrar sesión y quitar la contraseña.

Verificado a mano durante el desarrollo:

- `npm run build` con base `/antiabeto/`, `/` y repo `<usuario>.github.io`, y `verify:dist` en cada caso (recursos bajo la base correcta, fuentes incluidas, sin claves privadas).
- Recorrido completo en navegador (Chromium, 1280 px y 390 px) sobre la compilación de producción servida en `/antiabeto/`: landing, crear árbol, copiar enlace, página pública, catálogo con búsqueda y filtros, postal, envío, panel privado, apertura, galería, descarga de postal, balance PNG y borrado. Sin errores de consola.
- Idiomas en navegador (Chromium, 1280 px y 390 px, los 12 idiomas distintos del español): portada, crear, catálogo, café, árbol público, postal, entrar, privacidad y panel, sin desbordamiento horizontal ni errores de consola. Balance, postal y tarjeta de la llave generados en japonés y ruso.
- Migración SQL ejecutada en PGlite (Postgres en WASM) emulando los roles de Supabase: `anon` y `authenticated` no pueden leer, insertar, actualizar ni borrar, ni ejecutar las funciones; las restricciones de las tablas rechazan datos inválidos; el límite de peticiones y el borrado en cascada funcionan; y RLS sigue ocultando las filas aunque se vuelvan a dar permisos.
- Migración de acceso en PGlite: tema `michi` aceptado y temas desconocidos rechazados, la contraseña solo admite el formato PBKDF2, las sesiones solo guardan hashes únicos y se borran con el árbol, y `anon`/`authenticated` no leen ni sesiones ni árboles. La migración se puede aplicar dos veces sin error.
- Edge Functions: comprobación de tipos con `deno check`, y medición de PBKDF2 en Deno (unos 70 ms al crear, 120 ms al comprobar).
- El build se detiene con claves `sb_secret_` y JWT `service_role`.
- La app compilada con Supabase configurado llama a `/functions/v1/...` sin enviar el token en peticiones públicas.

**No verificado**: las Edge Functions no se han ejecutado contra un proyecto Supabase real, porque no había uno disponible durante el desarrollo. Tras desplegar, haz una prueba completa (crear un árbol, enviar un regalo, abrir el panel privado) antes de compartir la web.

---

## Estructura del proyecto

```
.github/workflows/deploy.yml   Despliegue a GitHub Pages
public/                        favicon, og-image, apple-touch-icon, .nojekyll
scripts/check-dist.mjs         Verificación de dist/ tras el build
src/
  components/art/              Ilustraciones SVG propias (árbol, paquetes, glifos, regalos)
  components/ui/               shadcn/ui reestilizado
  components/owner/            Panel privado: apertura, balance, ajustes
  i18n/                        Idiomas: es.ts (origen), locales/*.ts (traducciones), selector y carga
  lib/api/                     Backend: supabase.ts (real), demo.ts (localStorage)
  lib/canvas.ts                Generación de imágenes (balance y postales)
  pages/                       Landing, crear, catálogo, árbol público, postal, panel, legales
  test/                        Tests de Vitest
supabase/
  migrations/                  Tablas, índices, RLS y funciones SQL
  functions/_shared/           Catálogo, moderación y validación (compartidos con la web)
  functions/<función>/         Edge Functions
  config.toml                  verify_jwt de las funciones
```
