'use strict';

const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const temporal = fs.mkdtempSync(path.join(os.tmpdir(), 'hnc-bd-'));
process.env.DB_PATH = path.join(temporal, 'prueba.db');

const { db, consultas } = require('../src/db');
const dueñoUno = Number(consultas.crearUsuario.run('uno', 'hash').lastInsertRowid);
const dueñoDos = Number(consultas.crearUsuario.run('dos', 'hash').lastInsertRowid);

after(() => {
  db.close();
  fs.rmSync(temporal, { recursive: true, force: true });
});

test('el DNI duplicado se rechaza en la base de datos', () => {
  consultas.crearContacto.run(dueñoUno, 'Ana', 'Pérez', '11111111', Buffer.from([1]), 'image/png');
  assert.throws(
    () => consultas.crearContacto.run(dueñoDos, 'Luis', 'Ruiz', '11111111', Buffer.from([1]), 'image/png'),
    /UNIQUE constraint failed: contacts\.dni/
  );
});

test('un DNI de 7 dígitos se rechaza por la restricción CHECK', () => {
  assert.throws(
    () => consultas.crearContacto.run(dueñoUno, 'Mina', 'Vargas', '1234567', Buffer.from([1]), 'image/png'),
    /CHECK constraint failed/
  );
});

test('borrar un contacto elimina sus teléfonos y correos', () => {
  const id = Number(consultas.crearContacto.run(dueñoUno, 'Sara', 'López', '22222222', Buffer.from([1]), 'image/png').lastInsertRowid);
  consultas.crearTelefono.run(id, '987654321');
  consultas.crearCorreo.run(id, 'sara@ejemplo.com');

  consultas.borrarContacto.run(id, dueñoUno);

  assert.equal(consultas.listarTelefonos.all(id).length, 0);
  assert.equal(consultas.listarCorreos.all(id).length, 0);
});

test('la búsqueda solo devuelve contactos del usuario autenticado', () => {
  consultas.crearContacto.run(dueñoDos, 'Pedro', 'Núñez', '33333333', Buffer.from([1]), 'image/png');
  const propios = consultas.listarContactos.all(dueñoUno, '', '', '', '');
  assert.ok(propios.length > 0);
  assert.ok(propios.every((c) => c.dni !== '33333333'));
});

test('no se puede borrar ni leer un contacto ajeno', () => {
  const ajeno = db.prepare('SELECT id FROM contacts WHERE dni = ?').get('33333333');
  assert.equal(consultas.buscarContacto.get(ajeno.id, dueñoUno), undefined);
  assert.equal(consultas.borrarContacto.run(ajeno.id, dueñoUno).changes, 0);
});
