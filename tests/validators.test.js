'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const v = require('../src/validators');

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x01]);
const JPG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);

function fotoValida() {
  return { mimetype: 'image/png', buffer: PNG, size: PNG.length };
}

function contactoBase(cambios = {}) {
  return {
    nombres: 'Ana',
    apellidos: 'Pérez',
    dni: '12345678',
    telefonos: ['987654321'],
    correos: [],
    ...cambios
  };
}

test('el registro valida usuario y contraseña', () => {
  const errores = [];
  assert.equal(v.validarUsername('demo_user.1', errores), 'demo_user.1');
  assert.equal(v.validarPassword('Demo12345!', errores), 'Demo12345!');
  assert.equal(errores.length, 0);

  ['ab', 'usuario con espacio', 'ñandú'].forEach((usuario) => {
    const erroresUsuario = [];
    v.validarUsername(usuario, erroresUsuario);
    assert.equal(erroresUsuario.length, 1, `debería rechazar usuario: ${usuario}`);
  });

  const erroresClave = [];
  v.validarPassword('corta', erroresClave);
  assert.equal(erroresClave.length, 1);
});

test('el DNI acepta 8 dígitos y rechaza otros formatos', () => {
  assert.deepEqual(v.validarDni('12345678', []), '12345678');
  const errores = [];
  v.validarDni('1234567', errores);
  v.validarDni('abc45678', errores);
  assert.equal(errores.length, 2);
});

test('los teléfonos peruanos aceptan celular de 9 dígitos y fijo de 7', () => {
  const errores = [];
  assert.equal(v.validarTelefono('987654321', errores), '987654321');
  assert.equal(v.validarTelefono('0123456', errores), '0123456');
  v.validarTelefono('12345', errores);
  assert.equal(errores.length, 1);
});

test('el correo exige formato válido y se normaliza', () => {
  const errores = [];
  assert.equal(v.validarCorreo('ANA@EJEMPLO.COM', errores), 'ana@ejemplo.com');
  assert.equal(errores.length, 0);
});

test('el correo rechaza casos borde', () => {
  const invalidos = [
    'sin-arroba',
    'ana@ejemplo..com',
    'ana@.ejemplo.com',
    '.ana@ejemplo.com',
    'ana.@ejemplo.com',
    'ana@ejemplo.c',
    'ana@-ejemplo.com',
    'ana@ejemplo.com.',
    'ana dos@ejemplo.com'
  ];
  invalidos.forEach((correo) => {
    const errores = [];
    v.validarCorreo(correo, errores);
    assert.equal(errores.length, 1, `debería rechazar: ${correo}`);
  });
});

test('el dominio se valida por forma, no por proveedor', () => {
  const aceptados = [
    ['Juan@Empresa.COM.PE', 'juan@empresa.com.pe'],
    ['usuario+facturas@gmail.com', 'usuario+facturas@gmail.com'],
    ['compras@proveedor.com', 'compras@proveedor.com']
  ];

  aceptados.forEach(([entrada, esperado]) => {
    const errores = [];
    assert.equal(v.validarCorreo(entrada, errores), esperado);
    assert.equal(errores.length, 0, `debería aceptar: ${entrada}`);
  });

  const errores = [];
  v.validarCorreo('ana@ejemplo..com', errores);
  assert.equal(errores.length, 1);
});

test('un contacto sin teléfono ni correo se rechaza', () => {
  const resultado = v.validarContacto(contactoBase({ telefonos: [], correos: [] }), fotoValida());
  assert.ok(resultado.errores.some((e) => e.includes('al menos un teléfono o un correo')));
});

test('la foto se valida por firma real y por tamaño', () => {
  const erroresFirma = [];
  v.validarFoto({ mimetype: 'image/png', buffer: JPG, size: JPG.length }, erroresFirma);
  assert.equal(erroresFirma.length, 1);

  const erroresTamano = [];
  v.validarFoto({ mimetype: 'image/png', buffer: PNG, size: v.LIMITE_FOTO + 1 }, erroresTamano);
  assert.equal(erroresTamano.length, 1);

  const correcta = [];
  assert.equal(v.validarFoto(fotoValida(), correcta).mime, 'image/png');
  assert.equal(correcta.length, 0);
});

test('los teléfonos y correos repetidos se eliminan', () => {
  const resultado = v.validarContacto(
    contactoBase({ telefonos: ['987654321', '987654321'], correos: ['A@E.COM', 'a@e.com'] }),
    fotoValida()
  );
  assert.deepEqual(resultado.valores.telefonos, ['987654321']);
  assert.deepEqual(resultado.valores.correos, ['a@e.com']);
  assert.equal(resultado.errores.length, 0);
});
