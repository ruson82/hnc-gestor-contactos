# Diseño de la interfaz — HNC Gestor de Contactos

## Entrega oficial

El diseño está en Figma, compartido con **«cualquiera con el enlace puede ver»**:

[Enlace al diseño en Figma](https://www.figma.com/design/y3bCaDSz5lPHhBlLFQ10wC/HNC-Gestor-de-Contactos-%E2%80%93-Dise%C3%B1o?node-id=0-1&t=eNO7oI2j3urYKxbD-1)

El archivo tiene tres páginas, una por pantalla, con marcos de 1440 × 900 y elementos nativos editables:

- `01_Login`
- `02_Lista_contactos`
- `03_Formulario_contacto`

## Implementación

La interfaz se implementó directamente con **EJS + CSS propio**, sin framework frontend. El Figma es la referencia de diseño; el código del repositorio es la implementación real.

## Pantallas

1. **Iniciar sesión**: encabezado, tarjeta centrada, usuario, contraseña, botón *Iniciar sesión* y enlace al registro.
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
