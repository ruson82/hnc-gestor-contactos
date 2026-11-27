'use strict';

const crypto = require('node:crypto');

// El token vive en la sesión, por lo que un atacante que solo conoce la cookie del navegador
// no puede construir un formulario válido desde otro sitio.
function generarToken(req, res, next) {
  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  }
  res.locals.csrfToken = req.session.csrfToken;
  next();
}

function verificarToken(req, res, next) {
  const recibido = String(req.body?._csrf ?? '');
  const esperado = String(req.session.csrfToken ?? '');

  const izquierda = Buffer.from(recibido);
  const derecha = Buffer.from(esperado);
  const coincidence = izquierda.length === derecha.length && crypto.timingSafeEqual(izquierda, derecha);

  if (!coincidence) {
    return res.status(403).render('error', { titulo: 'Solicitud rechazada', mensaje: 'Token CSRF inválido.', csrfToken: esperado });
  }
  return next();
}

module.exports = { generarToken, verificarToken };
