'use strict';

const express = require('express');
const bcrypt = require('bcryptjs');
const { consultas } = require('../db');
const { validarUsername, validarPassword } = require('../validators');
const { verificarToken } = require('../csrf');

const router = express.Router();

function requireAuth(req, res, next) {
  if (!req.session.usuario) {
    return res.redirect('/login');
  }
  return next();
}

function iniciarSesion(req, res, id, username) {
  // Se renueva el identificador de sesión para evitar fijación de sesión.
  req.session.regenerate((error) => {
    if (error) {
      return res.status(500).render('error', { titulo: 'Error', mensaje: 'No se pudo iniciar la sesión.' });
    }
    req.session.usuario = { id, username };
    delete req.session.csrfToken;
    return res.redirect('/contactos');
  });
}

router.get('/login', (req, res) => {
  if (req.session.usuario) return res.redirect('/contactos');
  return res.render('login', { errores: [], valores: {} });
});

router.post('/login', verificarToken, (req, res) => {
  const username = String(req.body.username ?? '').trim();
  const password = String(req.body.password ?? '');
  const errores = [];

  const usuario = consultas.buscarUsuario.get(username);
  if (!usuario || !bcrypt.compareSync(password, usuario.password_hash)) {
    errores.push('Usuario o contraseña incorrectos.');
  }

  if (errores.length) {
    return res.status(401).render('login', { errores, valores: { username } });
  }
  return iniciarSesion(req, res, usuario.id, usuario.username);
});

router.get('/registro', (req, res) => {
  if (req.session.usuario) return res.redirect('/contactos');
  return res.render('registro', { errores: [], valores: {} });
});

router.post('/registro', verificarToken, (req, res) => {
  const errores = [];
  const username = validarUsername(req.body.username, errores);
  const password = validarPassword(req.body.password, errores);

  if (errores.length) {
    return res.status(400).render('registro', { errores, valores: { username } });
  }

  try {
    const resultado = consultas.crearUsuario.run(username, bcrypt.hashSync(password, 12));
    return iniciarSesion(req, res, Number(resultado.lastInsertRowid), username);
  } catch (error) {
    if (String(error.message).includes('UNIQUE')) {
      errores.push('Ese usuario ya está registrado.');
      return res.status(409).render('registro', { errores, valores: { username } });
    }
    throw error;
  }
});

router.post('/logout', verificarToken, (req, res) => {
  req.session.destroy(() => res.redirect('/login'));
});

module.exports = { router, requireAuth };
