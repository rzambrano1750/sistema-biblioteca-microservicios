// Importamos Cors.
const cors = require('cors');

// Importamos Express para crear nuestra API REST.
const express = require('express');

// Importamos la conexión a la base de datos.
const db = require('./database');

// Creamos la aplicación.
const app = express();

// Permitimos recibir información en formato JSON.
app.use(cors());
app.use(express.json());

// Puerto donde funcionará el microservicio.
const PORT = 3001;

// Ruta principal para comprobar el funcionamiento.
app.get('/', (req, res) => {
    res.json({
        mensaje: 'Microservicio de Usuarios funcionando correctamente'
    });
});

// Registrar un nuevo usuario.
app.post('/usuarios', (req, res) => {
    const { nombre, correo, telefono } = req.body;

    // Validamos los campos obligatorios.
    if (!nombre || !correo) {
        return res.status(400).json({
            error: 'El nombre y el correo son obligatorios'
        });
    }

    try {
        const resultado = db.prepare(`
            INSERT INTO usuarios (nombre, correo, telefono)
            VALUES (?, ?, ?)
        `).run(nombre, correo, telefono || null);

        res.status(201).json({
            mensaje: 'Usuario registrado correctamente',
            id: resultado.lastInsertRowid
        });

    } catch (error) {
        if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
            return res.status(409).json({
                error: 'El correo ya está registrado'
            });
        }

        res.status(500).json({
            error: 'Error al registrar el usuario'
        });
    }
});

// Consultar todos los usuarios registrados.
app.get('/usuarios', (req, res) => {
    const usuarios = db.prepare(
        'SELECT * FROM usuarios ORDER BY id DESC'
    ).all();

    res.json(usuarios);
});

// Consultar un usuario por su ID.
// Esta ruta también servirá al microservicio de Préstamos.
app.get('/usuarios/:id', (req, res) => {
    const usuario = db.prepare(
        'SELECT * FROM usuarios WHERE id = ?'
    ).get(req.params.id);

    if (!usuario) {
        return res.status(404).json({
            error: 'Usuario no encontrado'
        });
    }

    res.json(usuario);
});

// Iniciamos el servidor.
app.listen(PORT, () => {
    console.log(`Microservicio de Usuarios activo en http://localhost:${PORT}`);
});
