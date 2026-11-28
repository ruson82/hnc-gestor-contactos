'use strict';

// Cabeceras simples que reducen el riesgo de clicking y de adivinanza de tipos MIME.
function cabecerasSeguras(req, res, next) {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('X-Frame-Options', 'DENY');
  res.set('Referrer-Policy', 'no-referrer');
  next();
}

module.exports = cabecerasSeguras;
