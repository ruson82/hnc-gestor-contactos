# Instrucciones del agente — HNC Gestor de Contactos

Este repositorio es la entrega del ejercicio práctico para el puesto de Practicante de desarrollo de software con IA de HNC.

## Contexto

Se necesita un sistema web sencillo para gestionar contactos de clientes y proveedores. El problema original es que estaban en hojas de cálculo: se pierden datos, hay duplicados y cualquiera puede ver todo.

## Reglas de trabajo obligatorias

1. Responder y documentar siempre en español. Los identificadores de código pueden ir en inglés.
2. El agente propone código; la persona responsable lo revisa, lo entiende y lo corrige. Cada línea debe poder explicarse en la entrevista.
3. No inventar funcionalidades fuera de alcance. Preferir una solución pequeña y comprensible antes que una elegante e inexplicable.
4. Hacer commits pequeños y descriptivos a medida que avanza el trabajo. No reescribir el historial al final (sin `rebase`, sin `squash`, sin `push --force`).
5. Ninguna clave real en el repositorio. Usar `.env.example` y mantener `.env` ignorado por Git.
6. Toda validación de negocio se aplica en el servidor, no solo en el navegador.
7. Cada contacto pertenece al usuario que lo creó. Ningún usuario debe ver, editar, borrar ni descargar la foto de un contacto ajeno.
8. La foto se guarda como BLOB en SQLite y se sirve por un endpoint autenticado. No se escribe en el directorio público.
9. La sesión se guarda en SQLite mediante `connect-sqlite3`, con cookie `httpOnly`, `sameSite=lax` y `secure` solo en producción.
10. Las consultas a la base de datos siempre usan parámetros, nunca concatenación de texto.
11. Verificar el trabajo con `npm test`, ejecución manual de la aplicación y consultas directas a SQLite.
12. Añadir cabeceras HTTP de seguridad (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`) sin dependencias externas.
13. Mostrar una confirmación breve tras crear, editar o eliminar contactos, guardada en la sesión y consumida en una sola respuesta.

## Decisiones de stack

Node.js + Express + EJS + express-session + SQLite con SQL explícito (`better-sqlite3`). Se eligió este stack por transparencia: el recorrido de una petición se puede seguir línea por línea en la entrevista.

## Estructura

- `src/app.js`: configuración de Express y middleware global.
- `src/db.js`: conexión a SQLite y compilación de consultas preparadas.
- `src/validators.js`: reglas de negocio del servidor.
- `src/routes/auth.js`: registro, inicio de sesión, cierre de sesión y protección de rutas.
- `src/csrf.js`: token anti-CSRF basado en la sesión.
- `src/headers.js`: cabeceras HTTP de seguridad.
- `src/routes/`: rutas de contactos y fotos.
- `src/views/`: plantillas EJS.
- `db/schema.sql`: esquema relacional.
- `scripts/`: creación de base de datos y usuario de prueba.
- `tests/`: pruebas de las reglas de negocio.
