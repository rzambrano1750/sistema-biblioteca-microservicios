// Importamos SQLite para administrar la base de datos.
const Database = require('better-sqlite3');

// Creamos la base de datos independiente de libros.
const db = new Database('libros.db');

// Creamos la tabla de libros.
db.exec(`
    CREATE TABLE IF NOT EXISTS libros (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        titulo TEXT NOT NULL,
        autor TEXT NOT NULL,
        categoria TEXT,
        disponible INTEGER NOT NULL DEFAULT 1
    )
`);

// Exportamos la conexión.
module.exports = db;
