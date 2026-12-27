// Importamos SQLite para almacenar los préstamos.
const Database = require('better-sqlite3');

// Creamos la base de datos independiente de préstamos.
const db = new Database('prestamos.db');

// Creamos la tabla de préstamos.
db.exec(`
    CREATE TABLE IF NOT EXISTS prestamos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        usuario_id INTEGER NOT NULL,
        libro_id INTEGER NOT NULL,
        fecha_prestamo TEXT NOT NULL,
        estado TEXT NOT NULL DEFAULT 'Activo'
    )
`);

// Creamos la tabla para conservar el historial de devoluciones.
db.exec(`
    CREATE TABLE IF NOT EXISTS historial_devoluciones (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        usuario_id INTEGER NOT NULL,
        libro_id INTEGER NOT NULL,
        usuario_nombre TEXT NOT NULL,
        libro_titulo TEXT NOT NULL,
        fecha_prestamo TEXT NOT NULL,
        fecha_devolucion TEXT NOT NULL
    )
`);

// Exportamos la conexión a la base de datos.
module.exports = db;
