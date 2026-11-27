'use strict';

const { db, rutaDb } = require('../src/db');
const tablas = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").all();
console.log(`Base de datos lista en: ${rutaDb}`);
console.log(`Tablas: ${tablas.map((t) => t.name).join(', ')}`);
db.close();
