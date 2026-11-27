'use strict';

const bcrypt = require('bcryptjs');
const { db, consultas } = require('../src/db');

// Usuario de demostración. La contraseña está documentada en el README y no es una clave real.
const username = process.env.USUARIO_PRUEBA || 'demo';
const password = process.env.CLAVE_PRUEBA || 'Demo12345!';

const existe = consultas.buscarUsuario.get(username);
if (existe) {
  console.log(`El usuario "${username}" ya existe; no se modificó.`);
} else {
  consultas.crearUsuario.run(username, bcrypt.hashSync(password, 12));
  console.log(`Usuario de prueba creado: ${username} / ${password}`);
}
db.close();
