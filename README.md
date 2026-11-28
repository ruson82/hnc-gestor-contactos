# HNC Gestor de Contactos

Sistema web sencillo para gestionar contactos de clientes y proveedores. Se entrega como **monolito**: una sola aplicación de Node.js sirve las pantallas, el servidor y la base de datos relacional.

## Cómo levantar el proyecto

Requisitos: Node.js 18 o superior y npm. No hace falta instalar PostgreSQL ni SQLite por separado.

```bash
npm install
cp .env.example .env
```

Edita `.env` y cambia `SESSION_SECRET` por una cadena larga y aleatoria. El resto de valores puede quedarse como está.

```bash
npm run db:init     # crea el archivo SQLite y aplica db/schema.sql
npm run seed        # crea el usuario de prueba
npm start
```

Abre <http://localhost:3000>.

**Usuario de prueba:** `demo` / `Demo12345!`

También puedes registrarte desde `/registro`. Para volver a empezar, borra `data/contactos.db` y ejecuta de nuevo `npm run db:init` y `npm run seed`.

Pruebas automatizadas:

```bash
npm test
```

## Reglas de negocio y por qué

| Regla | Dónde se aplica | Por qué |
|---|---|---|
| DNI de exactamente 8 dígitos y **único** | `validators.js` y `UNIQUE` + `CHECK` en `schema.sql` | El problema original eran contactos duplicados en hojas de cálculo. La restricción en la base de datos evita que un descuido o una respuesta concurrente rompa la regla. |
| Nombres y apellidos entre 2 y 80 caracteres | `validators.js` y `CHECK` | Evita registros vacíos o desproporcionados. |
| Teléfono peruano: 9 dígitos empezando en 9 (celular) o 7 dígitos empezando en 0 (fijo, ej. `0123456`) | `validators.js` | El contexto es Perú; se definió un formato explicable en lugar de aceptar cualquier texto. |
| Correo válido y único por contacto | `validators.js` y `UNIQUE (contact_id, correo)` | Se normaliza a minúsculas para que `A@x.com` y `a@x.com` no sean dos registros distintos. Se rechazan puntos consecutivos o en los extremos, etiquetas de dominio vacías y TLD de un carácter. El dominio se valida por **forma**, sin exigir un proveedor concreto: el sistema debe admitir correos corporativos de clientes y proveedores. |
| Al menos un teléfono o un correo | `validators.js` | Un contacto sin medio de contacto no cumple la función del sistema. |
| Foto JPEG o PNG obligatoria, máximo 2 MB | `validators.js` con firma real de bytes | No basta con creer la extensión: se comprueba que el contenido coincide con el tipo declarado. |
| Cada contacto pertenece a un usuario | columna `user_id` y filtro en **todas** las consultas, incluida `/fotos/:id` | El caso dice que «cualquiera puede ver todo». Un contacto ajeno devuelve 404, también en la foto. |
| Búsqueda por nombre, apellido o DNI, máximo 50 resultados | `listarContactos` con `instr()` y parámetros | `instr()` evita tener que escapar `%` y `_` de `LIKE`; el límite mantiene la respuesta acotada. |

Todas las reglas se validan en el servidor. Las restricciones `maxlength` y `pattern` del navegador son solo ayuda al usuario, no la fuente de la verdad.

## Decisiones principales

### Stack

Node.js + Express + EJS + express-session + SQLite con SQL explícito (`better-sqlite3`). Se eligió por **transparencia**: el recorrido de una petición se puede seguir línea por línea — middleware, ruta, validación, consulta preparada y plantilla — sin un ORM ni un contenedor de inyección de dependencias por medio. El enunciado pide poder explicar cualquier parte del código, incluso la generada por IA, y este stack minimiza lo que hay que «creer» sin ver.

### Modelo de datos

- `users`: credenciales con contraseña en hash.
- `contacts`: datos del contacto, `user_id` y la foto como BLOB junto a su MIME.
- `contact_phones` y `contact_emails`: tablas hijas con `ON DELETE CASCADE`, porque una persona puede tener varios teléfonos y correos.
- `sessions`: la crea `connect-sqlite3` en el mismo archivo SQLite.
- `PRAGMA foreign_keys = ON` al abrir la conexión; sin esto, `CASCADE` no se activa en SQLite.

La alta, la edición y sus teléfonos/correos se guardan dentro de una **transacción**, para no dejar un contacto a medias.

### Sesión persistente

`express-session` con store en SQLite. Cookie `httpOnly`, `sameSite: 'lax'`, `secure` solo en producción y `maxAge` de 30 días. Al iniciar sesión se llama a `req.session.regenerate()` para evitar fijación de sesión. Al cerrar sesión se destruye. Así la sesión aguanta recargas, reinicios del proceso y el día siguiente.

### Seguridad

- Contraseñas con `bcryptjs` (coste 12); nunca se guardan en texto plano.
- CSRF: token por sesión, comparado con `crypto.timingSafeEqual`; va en **todos** los formularios POST, incluidos login, registro, logout y borrado.
- Consultas siempre parametrizadas mediante sentencias preparadas.
- Salida HTML escapada por EJS (`<%= %>`).
- Fotos validadas por firma y servidas por `/fotos/:id` con autorización y `Cache-Control: private, no-store`; nunca se escriben en `public/`.
- Sin claves en el repositorio: `.env` está en `.gitignore` y se entrega `.env.example`.
- Cabeceras HTTP de seguridad aplicadas por `src/headers.js`: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` y `Referrer-Policy: no-referrer`.

### Interfaz

Plantillas EJS y CSS propio, sin framework frontend. El borrado pide confirmación antes de enviarse y el listado admite desplazamiento horizontal en pantallas estrechas. Tras crear, editar o eliminar se muestra un aviso breve guardado en la sesión y consumido en una sola respuesta, para que no se repita al recargar. Así el usuario no tiene que buscar el contacto para saber si la acción funcionó. Las pantallas, la paleta y las decisiones están documentadas en `docs/diseno.md`, con el diseño editable en [Figma](https://www.figma.com/design/y3bCaDSz5lPHhBlLFQ10wC/HNC-Gestor-de-Contactos-%E2%80%93-Dise%C3%B1o?node-id=0-1&t=eNO7oI2j3urYKxbD-1).

## Cómo trabajé con la IA

Se usó **OpenCode** con el modelo `Big Pickle` como agente de desarrollo. El archivo `AGENTS.md` del repositorio contiene las instrucciones que lo guiaron: responder en español, validar en servidor, dueño por contacto, foto como BLOB, sesión en SQLite, commits pequeños y sin secretos.

Para qué se usó: generar el esquema, las sentencias preparadas, los validadores, el middleware de CSRF, las rutas, las plantillas EJS, los scripts de siembra y las pruebas. El agente propuso la estructura y el código; cada archivo fue revisado y analizado antes de aceptarlo.

Propuestas que se evaluaron y descartaron, con motivo:

- **Prisma/ORM:** más cómodo de escribir, pero añade un cliente generado y conceptos extra que habría que explicar. Se prefirió SQL explícito.
- **Angular en el frontend:** obliga a dos proyectos, build separado y CORS. Se prefirieron plantillas EJS dentro del monolito.
- **JWT para la sesión:** caduca y exige renovación; aquí no aporta nada frente a una sesión de servidor con cookie persistente.
- **Fotos en disco:** obliga a manejar rutas, nombres aleatorios y `path traversal`. Se prefirió guardarlas como BLOB.
- **Sesión en memoria del proceso:** se pierde al reiniciar, así que «volver al día siguiente» no quedaría demostrado. Se usó store en SQLite.

Correcciones durante la revisión: se colocó el middleware de `multer` antes de la verificación de CSRF porque el token viaja en el cuerpo `multipart/form-data`; la edición reutiliza la foto guardada cuando no se sube una nueva; el título de las plantillas se asigna antes del `include` del encabezado; y el filtro por dueño se añadió también a la ruta de la foto. En una revisión posterior se reforzó el validador de correo con casos borde y se añadieron las cabeceras HTTP de seguridad.

Cómo se verificó:

1. `npm test`: 14 pruebas con `node:test` sobre usuario y contraseña de registro, DNI, teléfonos, correos (casos borde y dominios corporativos), foto, duplicados, `CHECK`, `CASCADE` y dueño.
2. Prueba manual con `curl` y cookie jar: login (302 a `/contactos`), alta con foto (302 al detalle), listado, detalle (200), foto (200 `image/png`), borrado (302), DNI inválido (400 con mensaje), petición sin CSRF (403), contacto ajeno (404) y sin sesión (302 a `/login`).
3. Consultas directas con `sqlite3` para comprobar tablas y restricciones.
4. `curl -I http://localhost:3000/login` para comprobar las tres cabeceras HTTP de seguridad.
5. Recorrido en navegador: crear, editar y borrar un contacto comprobando el aviso correspondiente y que desaparece al recargar.

## Qué agregué por mi cuenta («Tu propuesta»)

1. **Dueño por contacto:** `user_id` en cada contacto y filtro en todas las consultas. Ataca directamente el problema de que «cualquiera puede ver todo» del enunciado, y evita IDOR. Coste bajo y se explica solo.
2. **Pruebas automatizadas de las reglas:** son la evidencia de que el código generado por IA fue verificado, no simplemente aceptado.
3. **Cabeceras HTTP de seguridad:** tres líneas en un middleware propio, sin dependencias. Reducen el riesgo de *clickjacking* y de adivinanza de tipos MIME, y se explican en una frase cada una.
4. **Avisos de confirmación:** aprovechan la sesión que ya existía; no añaden dependencias y hacen visible el resultado de cada acción.

**Qué dejé fuera y por qué:** Angular, Stripe, roles complejos, JWT, Docker/Kubernetes y búsqueda de texto completo. El enunciado prefiere algo pequeño, bien pensado y que se pueda explicar; cada una de esas piezas añadiría superficie sin mejorar las seis pistas pedidas.

## Qué mejoraría con más tiempo

- Importación desde CSV, con detección y fusión de duplicados por DNI (es el origen real del problema).
- Borrado lógico y auditoría de quién creó y modificó cada contacto.
- Límite de intentos de login y registro de eventos de seguridad.
- PostgreSQL en producción con TLS y copias de seguridad.
- Más pruebas de integración sobre los formularios y paginación en el listado.

## Entrega

El repositorio público contiene el código, los archivos del agente (`AGENTS.md`), el historial de commits incrementales y este README. El ZIP se genera sin `node_modules`, sin `.env`, sin `data/` y sin bases de datos.
