'use strict';

require('dotenv').config();

const path = require('node:path');
const express = require('express');
const session = require('express-session');
const SQLiteStore = require('connect-sqlite3')(session);
const { generarToken } = require('./csrf');
const cabecerasSeguras = require('./headers');
const { router: rutasAuth } = require('./routes/auth');
const rutasContactos = require('./routes/contacts');

const app = express();
const rutaDb = path.resolve(process.cwd(), process.env.DB_PATH || './data/contactos.db');

app.use(cabecerasSeguras);

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, '..', 'public')));

// La sesión vive en SQLite: sobrevive a recargas, reinicios del proceso y al día siguiente.
app.use(session({
  store: new SQLiteStore({ db: path.basename(rutaDb), dir: path.dirname(rutaDb) }),
  secret: process.env.SESSION_SECRET || 'secreto-de-desarrollo-no-usar-en-produccion',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 30 * 24 * 60 * 60 * 1000
  }
}));

app.use(generarToken);
app.use((req, res, next) => {
  res.locals.usuario = req.session.usuario ?? null;
  res.locals.flash = req.session.flash ?? null;
  delete req.session.flash;
  next();
});

app.get('/', (req, res) => res.redirect(req.session.usuario ? '/contactos' : '/login'));
app.use(rutasAuth);
app.use(rutasContactos);

app.use((req, res) => {
  res.status(404).render('error', { titulo: 'No encontrado', mensaje: 'La página solicitada no existe.' });
});

const puerto = Number(process.env.PORT || 3000);
if (require.main === module) {
  app.listen(puerto, () => console.log(`Aplicación lista en http://localhost:${puerto}`));
}

module.exports = app;
