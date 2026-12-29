// Importamos Cors
const cors = require('cors');
// Importamos Express.
const express = require('express');

// Importamos la base de datos.
const db = require('./database');

// Creamos la aplicación.
const app = express();

// Permitimos recibir datos JSON.
app.use(cors());
app.use(express.json());

// Puerto del microservicio de libros.
const PORT = 3002;

// Ruta principal para comprobar el funcionamiento.
app.get('/', (req, res) => {
    res.json({
        mensaje: 'Microservicio de Libros funcionando correctamente'
    });
});

// Registrar un libro.
app.post('/libros', (req, res) => {
    const { titulo, autor, categoria } = req.body;

    // Validamos los datos obligatorios.
    if (!titulo || !autor) {
        return res.status(400).json({
            error: 'El título y el autor son obligatorios'
        });
    }

    try {
        const resultado = db.prepare(`
            INSERT INTO libros (titulo, autor, categoria)
            VALUES (?, ?, ?)
        `).run(titulo, autor, categoria || null);

        res.status(201).json({
            mensaje: 'Libro registrado correctamente',
            id: resultado.lastInsertRowid
        });

    } catch (error) {
        res.status(500).json({
            error: 'Error al registrar el libro'
        });
    }
});

// Consultar todos los libros, disponibles y prestados.
app.get('/libros', (req, res) => {

    try {
        const libros = db.prepare(`
            SELECT * FROM libros
            ORDER BY id DESC
        `).all();

        res.json(libros);

    } catch (error) {
        res.status(500).json({
            error: 'Error al consultar los libros'
        });
    }

});

// Consultar un libro por su ID.
// Esta ruta será utilizada por el microservicio de Préstamos.
app.get('/libros/:id', (req, res) => {
    const libro = db.prepare(
        'SELECT * FROM libros WHERE id = ?'
    ).get(req.params.id);

    if (!libro) {
        return res.status(404).json({
            error: 'Libro no encontrado'
        });
    }

    res.json(libro);
});

// Actualizar la disponibilidad de un libro.
app.patch('/libros/:id/disponibilidad', (req, res) => {
    const { disponible } = req.body;

    if (disponible !== 0 && disponible !== 1) {
        return res.status(400).json({
            error: 'La disponibilidad debe ser 0 o 1'
        });
    }

    const resultado = db.prepare(`
        UPDATE libros SET disponible = ?
        WHERE id = ?
    `).run(disponible, req.params.id);

    if (resultado.changes === 0) {
        return res.status(404).json({
            error: 'Libro no encontrado'
        });
    }

    res.json({
        mensaje: 'Disponibilidad actualizada correctamente'
    });
});

// Iniciamos el servidor.
app.listen(PORT, () => {
    console.log(`Microservicio de Libros activo en http://localhost:${PORT}`);
});
