# Diseño de la interfaz — HNC Gestor de Contactos

## Herramienta

El diseño se implementó directamente con **EJS + CSS propio**, sin un proyecto de maquetación separado. Este archivo y `diseno.svg` documentan las pantallas y los estilos para que puedan revisarse, y el SVG puede importarse a Figma si se necesita un archivo editable.

Vista previa: [`diseno.png`](./diseno.png) — Archivo editable: [`diseno.svg`](./diseno.svg)

## Pantallas

1. **Iniciar sesión**: encabezado, tarjeta centrada, usuario, contraseña, botón *Entrar* y enlace al registro.
2. **Lista de contactos**: encabezado con usuario y cierre de sesión, botón *Nuevo contacto*, buscador, aviso de confirmación y tabla con foto, nombres, apellidos, DNI y acciones.
3. **Nuevo contacto**: formulario con nombres, apellidos, DNI, teléfonos, correos y foto; botones *Guardar* y *Cancelar*.

## Paleta

| Uso | Color |
|---|---|
| Fondo | `#F4F6F8` |
| Encabezado | `#193B57` |
| Botones | `#1A6FB0` |
| Hover de botones | `#155B91` |
| Texto principal | `#1C2733` |
| Bordes | `#D8E0E8` |
| Aviso de éxito | `#E8F6EE` / borde `#A8D8BC` / texto `#1D6338` |
| Aviso de error | `#FFE9E9` / borde `#E3A2A2` / texto `#8A1F1F` |

Tipografía: `Inter` o, en su defecto, la fuente del sistema.

## Decisiones

- La tabla va dentro de una tarjeta para separarla del fondo y soportar desplazamiento horizontal en pantallas estrechas.
- El buscador y el botón de alta quedan siempre visibles sobre el listado.
- Los avisos de confirmación aparecen sobre el contenido, no como diálogo bloqueante; se leen y desaparecen al recargar.
- El botón de eliminar es rojo y pide confirmación antes de enviar el formulario.
- La foto se muestra como miniatura de 48 × 48 px en la lista y a tamaño completo en el detalle.

## Cómo importarlo a Figma

1. Descargar `diseno.png` (vista previa) o `diseno.svg` (vectores) desde el repositorio.
2. Crear un archivo nuevo en Figma.
3. Arrastrar el SVG al lienzo; Figma lo convierte en vectores editables.
4. Compartir con **«Cualquier persona con el enlace puede ver»**.
5. Pegar ese enlace en el campo **Diseño** del formulario de entrega.
