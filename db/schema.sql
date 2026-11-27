PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE CHECK (length(username) BETWEEN 3 AND 40),
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS contacts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  nombres TEXT NOT NULL CHECK (length(nombres) BETWEEN 2 AND 80),
  apellidos TEXT NOT NULL CHECK (length(apellidos) BETWEEN 2 AND 80),
  dni TEXT NOT NULL UNIQUE CHECK (dni GLOB '[0-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9]'),
  photo BLOB,
  photo_mime TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS contact_phones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contact_id INTEGER NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
  numero TEXT NOT NULL CHECK (length(numero) BETWEEN 7 AND 9),
  UNIQUE (contact_id, numero)
);

CREATE TABLE IF NOT EXISTS contact_emails (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contact_id INTEGER NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
  correo TEXT NOT NULL CHECK (length(correo) BETWEEN 5 AND 120),
  UNIQUE (contact_id, correo)
);

CREATE INDEX IF NOT EXISTS idx_contacts_user ON contacts(user_id);
CREATE INDEX IF NOT EXISTS idx_contacts_dni ON contacts(dni);
CREATE INDEX IF NOT EXISTS idx_phones_contact ON contact_phones(contact_id);
CREATE INDEX IF NOT EXISTS idx_emails_contact ON contact_emails(contact_id);
