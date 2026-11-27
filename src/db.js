'use strict';

require('dotenv').config();

const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');

// La ruta de la base de datos se lee del entorno para no guardar secretos en el código.
const rutaDb = path.resolve(process.cwd(), process.env.DB_PATH || './data/contactos.db');
fs.mkdirSync(path.dirname(rutaDb), { recursive: true });

const db = new Database(rutaDb);
db.pragma('foreign_keys = ON');
db.pragma('journal_mode = WAL');

// El esquema se aplica al abrir la base de datos, así el proyecto arranca sin pasos manuales extra.
const esquema = fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8');
db.exec(esquema);

const consultas = {
  crearUsuario: db.prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)'),
  buscarUsuario: db.prepare('SELECT * FROM users WHERE username = ?'),

  crearContacto: db.prepare(`
    INSERT INTO contacts (user_id, nombres, apellidos, dni, photo, photo_mime)
    VALUES (?, ?, ?, ?, ?, ?)
  `),
  actualizarContacto: db.prepare(`
    UPDATE contacts
       SET nombres = ?, apellidos = ?, dni = ?, photo = ?, photo_mime = ?, updated_at = datetime('now')
     WHERE id = ? AND user_id = ?
  `),
  borrarContacto: db.prepare('DELETE FROM contacts WHERE id = ? AND user_id = ?'),
  buscarContacto: db.prepare('SELECT * FROM contacts WHERE id = ? AND user_id = ?'),
  buscarFoto: db.prepare('SELECT photo, photo_mime FROM contacts WHERE id = ? AND user_id = ?'),
  listarContactos: db.prepare(`
    SELECT id, nombres, apellidos, dni, created_at
      FROM contacts
     WHERE user_id = ?
       AND (? = '' OR instr(lower(nombres), lower(?)) > 0
                   OR instr(lower(apellidos), lower(?)) > 0
                   OR instr(dni, ?) > 0)
     ORDER BY id DESC
     LIMIT 50
  `),

  crearTelefono: db.prepare('INSERT INTO contact_phones (contact_id, numero) VALUES (?, ?)'),
  crearCorreo: db.prepare('INSERT INTO contact_emails (contact_id, correo) VALUES (?, ?)'),
  borrarTelefonos: db.prepare('DELETE FROM contact_phones WHERE contact_id = ?'),
  borrarCorreos: db.prepare('DELETE FROM contact_emails WHERE contact_id = ?'),
  listarTelefonos: db.prepare('SELECT numero FROM contact_phones WHERE contact_id = ? ORDER BY id'),
  listarCorreos: db.prepare('SELECT correo FROM contact_emails WHERE contact_id = ? ORDER BY id')
};

module.exports = { db, consultas, rutaDb };
