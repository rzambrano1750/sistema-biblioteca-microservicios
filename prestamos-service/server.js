
// Importamos Cors.
const cors = require('cors');

// Importamos Express para crear la API REST.
const express = require('express');

// Importamos Axios para comunicarnos con otros microservicios.
const axios = require('axios');

// Importamos la base de datos independiente de préstamos.
const db = require('./database');

// Creamos la aplicación.
const app = express();

// Permitimos recibir información en formato JSON.
app.use(cors());
app.use(express.json());

// Puerto del microservicio de préstamos.
const PORT = 3003;

// Direcciones de los otros microservicios.
const USUARIOS_URL = 'http://localhost:3001';
const LIBROS_URL = 'http://localhost:3002';

// Ruta principal para comprobar el funcionamiento.
app.get('/', (req, res) => {
    res.json({
        mensaje: 'Microservicio de Préstamos funcionando correctamente'
    });
});

// Registrar un préstamo.
app.post('/prestamos', async (req, res) => {
    const { usuario_id, libro_id } = req.body;

    if (
        !Number.isInteger(usuario_id) || usuario_id <= 0 ||
        !Number.isInteger(libro_id) || libro_id <= 0
    ) {
        return res.status(400).json({
            error: 'Debe proporcionar un ID válido de usuario y libro'
        });
    }

    try {
        // PRIMERA VALIDACIÓN: comprobar que el usuario exista.
        let usuario;

        try {
            const respuestaUsuario = await axios.get(
                `${USUARIOS_URL}/usuarios/${usuario_id}`
            );
            usuario = respuestaUsuario.data;
        } catch (error) {
            if (error.response && error.response.status === 404) {
                return res.status(404).json({
                    error: 'No se puede realizar el préstamo: el usuario no existe'
                });
            }
            throw error;
        }

        // SEGUNDA VALIDACIÓN: comprobar que el libro exista.
        let libro;

        try {
            const respuestaLibro = await axios.get(
                `${LIBROS_URL}/libros/${libro_id}`
            );
            libro = respuestaLibro.data;
        } catch (error) {
            if (error.response && error.response.status === 404) {
                return res.status(404).json({
                    error: 'No se puede realizar el préstamo: el libro no existe'
                });
            }
            throw error;
        }

        // TERCERA VALIDACIÓN: verificar disponibilidad.
        if (libro.disponible !== 1) {
            return res.status(409).json({
                error: 'El libro no está disponible para préstamo'
            });
        }

        // Actualizar el libro como no disponible.
        await axios.patch(
            `${LIBROS_URL}/libros/${libro_id}/disponibilidad`,
            { disponible: 0 }
        );

        try {
            // Registrar el préstamo.
            const fecha = new Date().toISOString();

            const resultado = db.prepare(`
                INSERT INTO prestamos
                (usuario_id, libro_id, fecha_prestamo, estado)
                VALUES (?, ?, ?, 'Activo')
            `).run(usuario_id, libro_id, fecha);

            res.status(201).json({
                mensaje: 'Préstamo registrado correctamente',
                prestamo: {
                    id: resultado.lastInsertRowid,
                    usuario_id,
                    libro_id,
                    fecha_prestamo: fecha,
                    estado: 'Activo'
                }
            });

        } catch (error) {
            // Si falla el registro, devolver la disponibilidad.
            await axios.patch(
                `${LIBROS_URL}/libros/${libro_id}/disponibilidad`,
                { disponible: 1 }
            );

            throw error;
        }

    } catch (error) {
        console.error('Error al registrar préstamo:', error.message);

        res.status(503).json({
            error: 'No se pudo completar el préstamo. Verifique que los servicios estén activos.'
        });
    }
});


// Consultar préstamos activos mostrando nombres y títulos.
app.get('/prestamos', async (req, res) => {
    try {
        const prestamos = db.prepare(
            'SELECT * FROM prestamos'
        ).all();

        const prestamosCompletos = await Promise.all(
            prestamos.map(async (prestamo) => {
                const usuarioResponse = await axios.get(
                    `${USUARIOS_URL}/usuarios/${prestamo.usuario_id}`
                );

                const libroResponse = await axios.get(
                    `${LIBROS_URL}/libros/${prestamo.libro_id}`
                );

                return {
                    id: prestamo.id,
                    usuario_id: prestamo.usuario_id,
                    usuario_nombre: usuarioResponse.data.nombre,
                    libro_id: prestamo.libro_id,
                    libro_titulo: libroResponse.data.titulo,
                    fecha_prestamo: prestamo.fecha_prestamo,
                    estado: prestamo.estado
                };
            })
        );

        res.json(prestamosCompletos);

    } catch (error) {
        console.error('Error al consultar préstamos:', error.message);

        res.status(500).json({
            error: 'No se pudieron obtener los préstamos completos'
        });
    }
});


// Devolver un libro y guardar la información en el historial.
app.delete('/prestamos/:id', async (req, res) => {
    const id = Number(req.params.id);

    // Validar el ID del préstamo.
    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            error: 'ID de préstamo no válido'
        });
    }

    try {
        // 1. Buscar el préstamo activo.
        const prestamo = db.prepare(
            'SELECT * FROM prestamos WHERE id = ?'
        ).get(id);

        if (!prestamo) {
            return res.status(404).json({
                error: 'El préstamo no existe'
            });
        }

        // 2. Obtener información del usuario.
        const usuarioResponse = await axios.get(
            `${USUARIOS_URL}/usuarios/${prestamo.usuario_id}`
        );

        // 3. Obtener información del libro.
        const libroResponse = await axios.get(
            `${LIBROS_URL}/libros/${prestamo.libro_id}`
        );

        const usuarioNombre = usuarioResponse.data.nombre;
        const libroTitulo = libroResponse.data.titulo;

        // 4. Registrar la fecha de devolución.
        const fechaDevolucion = new Date().toISOString();

        // 5. Iniciar una transacción en la base de datos.
        const guardarDevolucion = db.transaction(() => {

            // Guardar los datos en el historial.
            db.prepare(`
                INSERT INTO historial_devoluciones (
                    usuario_id,
                    libro_id,
                    usuario_nombre,
                    libro_titulo,
                    fecha_prestamo,
                    fecha_devolucion
                )
                VALUES (?, ?, ?, ?, ?, ?)
            `).run(
                prestamo.usuario_id,
                prestamo.libro_id,
                usuarioNombre,
                libroTitulo,
                prestamo.fecha_prestamo,
                fechaDevolucion
            );

            // Eliminar el préstamo activo.
            const resultado = db.prepare(
                'DELETE FROM prestamos WHERE id = ?'
            ).run(id);

            if (resultado.changes === 0) {
                throw new Error('No se pudo eliminar el préstamo');
            }
        });

        // 6. Primero actualizar el libro como disponible.
        await axios.patch(
            `${LIBROS_URL}/libros/${prestamo.libro_id}/disponibilidad`,
            { disponible: 1 }
        );

        try {
            // 7. Guardar el historial y eliminar el préstamo.
            guardarDevolucion();

        } catch (error) {
            // Si falla el registro local, restaurar el estado
            // del libro para mantener la consistencia.
            await axios.patch(
                `${LIBROS_URL}/libros/${prestamo.libro_id}/disponibilidad`,
                { disponible: 0 }
            );

            throw error;
        }

        // 8. Confirmar la devolución.
        res.json({
            mensaje: 'Libro devuelto correctamente y guardado en el historial',
            devolucion: {
                prestamo_id: id,
                usuario: usuarioNombre,
                libro: libroTitulo,
                fecha_prestamo: prestamo.fecha_prestamo,
                fecha_devolucion: fechaDevolucion
            }
        });

    } catch (error) {
        console.error('Error al devolver libro:', error.message);

        res.status(500).json({
            error: 'No se pudo completar la devolución'
        });
    }
});


// Consultar todo el historial de devoluciones.
app.get('/historial', (req, res) => {
    try {
        const historial = db.prepare(`
            SELECT *
            FROM historial_devoluciones
            ORDER BY id DESC
        `).all();

        res.json(historial);

    } catch (error) {
        console.error('Error al consultar historial:', error.message);

        res.status(500).json({
            error: 'No se pudo obtener el historial de devoluciones'
        });
    }
});


// Iniciamos el servidor.
app.listen(PORT, () => {
    console.log(
        `Microservicio de Préstamos activo en http://localhost:${PORT}`
    );
});
