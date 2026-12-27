// Importamos SQLite para administrar la base de datos.
const Database = require('better-sqlite3');

// Creamos la base de datos de usuarios.
const db = new Database('usuarios.db');

// Creamos la tabla de usuarios si todavía no existe.
db.exec(`
    CREATE TABLE IF NOT EXISTS usuarios (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre TEXT NOT NULL,
        correo TEXT NOT NULL UNIQUE,
        telefono TEXT
    )
`);

// Exportamos la conexión para utilizarla en el servidor.
module.exports = db;
