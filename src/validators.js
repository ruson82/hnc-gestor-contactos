'use strict';

const LIMITE_FOTO = 2 * 1024 * 1024;
const TIPOS_FOTO = new Map([
  ['image/jpeg', [0xff, 0xd8, 0xff]],
  ['image/png', [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]]
]);

function texto(valor, campo, errores) {
  const limpio = String(valor ?? '').trim();
  if (limpio.length < 2 || limpio.length > 80) {
    errores.push(`${campo} debe tener entre 2 y 80 caracteres.`);
  }
  return limpio;
}

function validarUsername(valor, errores) {
  const limpio = String(valor ?? '').trim();
  if (!/^[A-Za-z0-9_.-]{3,40}$/.test(limpio)) {
    errores.push('El usuario debe tener entre 3 y 40 caracteres: letras, números, punto, guion o guion bajo.');
  }
  return limpio;
}

function validarPassword(valor, errores) {
  const clave = String(valor ?? '');
  if (clave.length < 8) {
    errores.push('La contraseña debe tener al menos 8 caracteres.');
  }
  return clave;
}

function validarDni(valor, errores) {
  const dni = String(valor ?? '').trim();
  if (!/^\d{8}$/.test(dni)) {
    errores.push('El DNI debe tener exactamente 8 dígitos.');
  }
  return dni;
}

function validarTelefono(valor, errores, etiqueta = 'Teléfono') {
  const numero = String(valor ?? '').trim();
  // Celular peruano: 9 dígitos y empieza en 9. Fijo: 7 dígitos y empieza en 0 (ej. 0123456).
  if (!/^9\d{8}$/.test(numero) && !/^0\d{6}$/.test(numero)) {
    errores.push(`${etiqueta} no es válido en el Perú: use 9 dígitos empezando en 9, o 7 dígitos empezando en 0.`);
  }
  return numero;
}

function validarCorreo(valor, errores, etiqueta = 'Correo') {
  const correo = String(valor ?? '').trim().toLowerCase();
  const partes = correo.split('@');
  const local = partes[0] ?? '';
  const dominio = partes[1] ?? '';
  const etiquetas = dominio.split('.');

  // Se rechazan puntos consecutivos o en los extremos, etiquetas vacías y TLD de un carácter.
  const localValido = /^[^\s@]+$/.test(local) && !local.startsWith('.') && !local.endsWith('.') && !local.includes('..');
  const dominioValido = etiquetas.length >= 2
    && etiquetas.every((etiqueta) => /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(etiqueta))
    && etiquetas[etiquetas.length - 1].length >= 2;

  if (correo.length > 120 || partes.length !== 2 || !localValido || !dominioValido) {
    errores.push(`${etiqueta} no tiene un formato válido.`);
  }
  return correo;
}

function validarFoto(archivo, errores) {
  if (!archivo || !archivo.buffer || archivo.buffer.length === 0) {
    errores.push('La foto es obligatoria.');
    return { buffer: null, mime: null };
  }

  if (archivo.size > LIMITE_FOTO) {
    errores.push('La foto no debe superar los 2 MB.');
    return { buffer: null, mime: null };
  }

  const firma = TIPOS_FOTO.get(archivo.mimetype);
  if (!firma || !archivo.buffer.subarray(0, firma.length).equals(Buffer.from(firma))) {
    errores.push('La foto debe ser JPEG o PNG y su contenido debe coincidir con el tipo declarado.');
    return { buffer: null, mime: null };
  }

  return { buffer: archivo.buffer, mime: archivo.mimetype };
}

function aArreglo(valor) {
  if (Array.isArray(valor)) return valor;
  return valor === undefined || valor === null || valor === '' ? [] : [valor];
}

function validarContacto(cuerpo, archivo) {
  const errores = [];
  const valores = {
    nombres: texto(cuerpo.nombres, 'Nombres', errores),
    apellidos: texto(cuerpo.apellidos, 'Apellidos', errores),
    dni: validarDni(cuerpo.dni, errores),
    telefonos: [...new Set(aArreglo(cuerpo.telefonos).map((t) => t.trim()).filter(Boolean))],
    correos: [...new Set(aArreglo(cuerpo.correos).map((c) => c.trim().toLowerCase()).filter(Boolean))]
  };

  if (valores.telefonos.length === 0 && valores.correos.length === 0) {
    errores.push('El contacto debe tener al menos un teléfono o un correo.');
  }
  valores.telefonos.forEach((t, i) => validarTelefono(t, errores, `Teléfono ${i + 1}`));
  valores.correos.forEach((c, i) => validarCorreo(c, errores, `Correo ${i + 1}`));

  const foto = validarFoto(archivo, errores);
  return { errores, valores, foto };
}

module.exports = {
  validarUsername,
  validarPassword,
  validarDni,
  validarTelefono,
  validarCorreo,
  validarFoto,
  validarContacto,
  LIMITE_FOTO
};
