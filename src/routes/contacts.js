'use strict';

const express = require('express');
const multer = require('multer');
const { db, consultas } = require('../db');
const { validarContacto } = require('../validators');
const { verificarToken } = require('../csrf');
const { requireAuth } = require('./auth');

const router = express.Router();
router.use(requireAuth);

// El archivo se mantiene en memoria para guardarlo como BLOB; nunca se escribe en public/.
const subida = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 }
}).single('foto');

function procesarFoto(req, res, next) {
  subida(req, res, (error) => {
    if (error) req.errorFoto = 'La foto no debe superar los 2 MB.';
    next();
  });
}

function obtenerContacto(id, idUsuario) {
  const contacto = consultas.buscarContacto.get(id, idUsuario);
  if (!contacto) return null;
  return {
    ...contacto,
    telefonos: consultas.listarTelefonos.all(id).map((f) => f.numero),
    correos: consultas.listarCorreos.all(id).map((f) => f.correo)
  };
}

function guardarMedios(id, telefonos, correos) {
  consultas.borrarTelefonos.run(id);
  consultas.borrarCorreos.run(id);
  telefonos.forEach((numero) => consultas.crearTelefono.run(id, numero));
  correos.forEach((correo) => consultas.crearCorreo.run(id, correo));
}

function responderFormulario(res, estado, opciones) {
  return res.status(estado).render('contactos/formulario', opciones);
}

router.get('/contactos', (req, res) => {
  const q = String(req.query.q ?? '').trim();
  const contactos = consultas.listarContactos.all(req.session.usuario.id, q, q, q, q);
  res.render('contactos/lista', { titulo: 'Contactos', contactos, q });
});

router.get('/contactos/nuevo', (req, res) => {
  responderFormulario(res, 200, {
    titulo: 'Nuevo contacto',
    accion: '/contactos',
    errores: [],
    contacto: { telefonos: [], correos: [] }
  });
});

router.post('/contactos', procesarFoto, verificarToken, (req, res) => {
  const { errores, valores, foto } = validarContacto(req.body, req.file);
  if (req.errorFoto) errores.push(req.errorFoto);

  if (errores.length) {
    return responderFormulario(res, 400, {
      titulo: 'Nuevo contacto',
      accion: '/contactos',
      errores,
      contacto: valores
    });
  }

  try {
    const id = db.transaction(() => {
      const resultado = consultas.crearContacto.run(
        req.session.usuario.id, valores.nombres, valores.apellidos, valores.dni, foto.buffer, foto.mime
      );
      const nuevoId = Number(resultado.lastInsertRowid);
      guardarMedios(nuevoId, valores.telefonos, valores.correos);
      return nuevoId;
    })();
    req.session.flash = { tipo: 'exito', mensaje: 'Contacto creado correctamente.' };
    return res.redirect(`/contactos/${id}`);
  } catch (error) {
    if (String(error.message).includes('UNIQUE')) {
      errores.push('Ya existe un contacto con ese DNI.');
      return responderFormulario(res, 409, {
        titulo: 'Nuevo contacto',
        accion: '/contactos',
        errores,
        contacto: valores
      });
    }
    throw error;
  }
});

router.get('/contactos/:id', (req, res) => {
  const contacto = obtenerContacto(Number(req.params.id), req.session.usuario.id);
  if (!contacto) {
    return res.status(404).render('error', { titulo: 'No encontrado', mensaje: 'Ese contacto no existe o no es tuyo.' });
  }
  return res.render('contactos/detalle', { titulo: `${contacto.nombres} ${contacto.apellidos}`, contacto });
});

router.get('/contactos/:id/editar', (req, res) => {
  const contacto = obtenerContacto(Number(req.params.id), req.session.usuario.id);
  if (!contacto) {
    return res.status(404).render('error', { titulo: 'No encontrado', mensaje: 'Ese contacto no existe o no es tuyo.' });
  }
  return responderFormulario(res, 200, {
    titulo: 'Editar contacto',
    accion: `/contactos/${contacto.id}/editar`,
    errores: [],
    contacto
  });
});

router.post('/contactos/:id/editar', procesarFoto, verificarToken, (req, res) => {
  const id = Number(req.params.id);
  const actual = obtenerContacto(id, req.session.usuario.id);
  if (!actual) {
    return res.status(404).render('error', { titulo: 'No encontrado', mensaje: 'Ese contacto no existe o no es tuyo.' });
  }

  // Si no suben foto nueva, se reutiliza la guardada para no obligar a volver a elegirla.
  const archivo = req.file || (actual.photo
    ? { mimetype: actual.photo_mime, buffer: actual.photo, size: actual.photo.length }
    : null);
  const { errores, valores, foto } = validarContacto(req.body, archivo);
  if (req.errorFoto) errores.push(req.errorFoto);

  if (errores.length) {
    return responderFormulario(res, 400, {
      titulo: 'Editar contacto',
      accion: `/contactos/${id}/editar`,
      errores,
      contacto: { ...valores, id }
    });
  }

  try {
    db.transaction(() => {
      consultas.actualizarContacto.run(
        valores.nombres, valores.apellidos, valores.dni, foto.buffer, foto.mime, id, req.session.usuario.id
      );
      guardarMedios(id, valores.telefonos, valores.correos);
    })();
    req.session.flash = { tipo: 'exito', mensaje: 'Contacto actualizado correctamente.' };
    return res.redirect(`/contactos/${id}`);
  } catch (error) {
    if (String(error.message).includes('UNIQUE')) {
      errores.push('Ya existe un contacto con ese DNI.');
      return responderFormulario(res, 409, {
        titulo: 'Editar contacto',
        accion: `/contactos/${id}/editar`,
        errores,
        contacto: { ...valores, id }
      });
    }
    throw error;
  }
});

router.post('/contactos/:id/eliminar', verificarToken, (req, res) => {
  consultas.borrarContacto.run(Number(req.params.id), req.session.usuario.id);
  req.session.flash = { tipo: 'exito', mensaje: 'Contacto eliminado correctamente.' };
  return res.redirect('/contactos');
});

router.get('/fotos/:id', (req, res) => {
  const foto = consultas.buscarFoto.get(Number(req.params.id), req.session.usuario.id);
  if (!foto || !foto.photo) {
    return res.status(404).send('Foto no encontrada.');
  }
  res.set('Cache-Control', 'private, no-store');
  return res.type(foto.photo_mime).send(foto.photo);
});

module.exports = router;
