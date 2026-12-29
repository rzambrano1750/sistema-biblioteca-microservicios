 // ==========================================
 // CONFIGURACIÓN DE LOS MICROSERVICIOS
 // ==========================================

const API_USUARIOS = 'http://localhost:3001';
const API_LIBROS = 'http://localhost:3002';
const API_PRESTAMOS = 'http://localhost:3003';


// ==========================================
// VARIABLES DEL CATÁLOGO
// ==========================================

let librosCatalogo = [];
let filtroEstado = 'todos';


// ==========================================
// FUNCIONES GENERALES
// ==========================================

function mostrarMensaje(texto, tipo = 'exito') {
    const mensaje = document.getElementById('mensaje');

    mensaje.textContent = texto;
    mensaje.className = tipo;

    setTimeout(() => {
        mensaje.textContent = '';
        mensaje.className = '';
    }, 4000);
}


async function solicitarAPI(url, opciones = {}) {
    const respuesta = await fetch(url, {
        ...opciones,
        headers: {
            'Content-Type': 'application/json',
            ...opciones.headers
        }
    });

    const datos = await respuesta.json();

    if (!respuesta.ok) {
        throw new Error(datos.error || 'Error al comunicarse con el servidor');
    }

    return datos;
}


// ==========================================
// NAVEGACIÓN
// ==========================================

function mostrarSeccion(nombre) {

    document.querySelectorAll('.seccion').forEach(seccion => {
        seccion.classList.add('oculto');
    });

    document.getElementById(nombre).classList.remove('oculto');

    if (nombre === 'inicio') actualizarPanel();
    if (nombre === 'usuarios') consultarUsuarios();
    if (nombre === 'libros') consultarLibros();
    if (nombre === 'prestamos') prepararPrestamos();
    if (nombre === 'historial') consultarHistorial();
}


// ==========================================
// REGISTRAR USUARIOS
// ==========================================

document.getElementById('formUsuario').addEventListener('submit', async (e) => {

    e.preventDefault();

    const usuario = {
        nombre: document.getElementById('nombreUsuario').value.trim(),
        correo: document.getElementById('correoUsuario').value.trim(),
        telefono: document.getElementById('telefonoUsuario').value.trim()
    };

    try {

        const resultado = await solicitarAPI(
            `${API_USUARIOS}/usuarios`,
            {
                method: 'POST',
                body: JSON.stringify(usuario)
            }
        );

        mostrarMensaje(resultado.mensaje);

        document.getElementById('formUsuario').reset();

        await consultarUsuarios();
        await actualizarPanel();

    } catch (error) {
        mostrarMensaje(error.message, 'error');
    }

});


// ==========================================
// CONSULTAR USUARIOS
// ==========================================

async function consultarUsuarios() {

    try {

        const usuarios = await solicitarAPI(`${API_USUARIOS}/usuarios`);

        const lista = document.getElementById('listaUsuarios');

        lista.innerHTML = '';

        if (usuarios.length === 0) {
            lista.textContent = 'No hay usuarios registrados.';
        }

        usuarios.forEach(usuario => {

            const elemento = document.createElement('div');
            elemento.className = 'registro';

            elemento.innerHTML = `
                <h3>${escaparHTML(usuario.nombre)}</h3>
                <p>Correo: ${escaparHTML(usuario.correo)}</p>
                <p>Teléfono: ${escaparHTML(usuario.telefono || 'No registrado')}</p>
            `;

            lista.appendChild(elemento);

        });

    } catch (error) {
        mostrarMensaje(error.message, 'error');
    }

}


// ==========================================
// REGISTRAR LIBROS
// ==========================================

document.getElementById('formLibro').addEventListener('submit', async (e) => {

    e.preventDefault();

    const libro = {
        titulo: document.getElementById('tituloLibro').value.trim(),
        autor: document.getElementById('autorLibro').value.trim(),
        categoria: document.getElementById('categoriaLibro').value.trim()
    };

    try {

        const resultado = await solicitarAPI(
            `${API_LIBROS}/libros`,
            {
                method: 'POST',
                body: JSON.stringify(libro)
            }
        );

        mostrarMensaje(resultado.mensaje);

        document.getElementById('formLibro').reset();

        await consultarLibros();
        await actualizarPanel();

    } catch (error) {
        mostrarMensaje(error.message, 'error');
    }

});


// ==========================================
// CONSULTAR LIBROS
// ==========================================

async function consultarLibros() {

    try {

        const libros = await solicitarAPI(`${API_LIBROS}/libros`);

        // Guardamos todos los libros recibidos.
        librosCatalogo = libros;

        // Actualizamos el catálogo aplicando los filtros.
        filtrarLibros();

    } catch (error) {
        mostrarMensaje(error.message, 'error');
    }

}


// ==========================================
// BUSCADOR Y FILTROS DEL CATÁLOGO
// ==========================================

// Buscar por título, autor o categoría.

function filtrarLibros() {

    const busqueda = document.getElementById('buscarLibro')
        .value.toLowerCase().trim();

    const librosFiltrados = librosCatalogo.filter(libro => {

        const titulo = String(libro.titulo || '').toLowerCase();
        const autor = String(libro.autor || '').toLowerCase();
        const categoria = String(libro.categoria || '').toLowerCase();

        const coincideBusqueda =
            titulo.includes(busqueda) ||
            autor.includes(busqueda) ||
            categoria.includes(busqueda);

        const disponible = Number(libro.disponible) === 1;

        let coincideEstado = true;

        if (filtroEstado === 'disponible') {
            coincideEstado = disponible;
        }

        if (filtroEstado === 'prestado') {
            coincideEstado = !disponible;
        }

        return coincideBusqueda && coincideEstado;

    });

    mostrarLibros(librosFiltrados);

}


// ==========================================
// FILTRAR POR DISPONIBILIDAD
// ==========================================

function filtrarPorEstado(estado) {

    filtroEstado = estado;

    filtrarLibros();

}


// ==========================================
// MOSTRAR LIBROS EN EL CATÁLOGO
// ==========================================

function mostrarLibros(libros) {

    const lista = document.getElementById('listaLibros');

    lista.innerHTML = '';

    if (libros.length === 0) {

        lista.innerHTML = `
            <div class="sin-resultados">
                <h3>🔎 No se encontraron libros</h3>
                <p>Intenta con otro título, autor o categoría.</p>
            </div>
        `;

        return;
    }

    libros.forEach(libro => {

        const elemento = document.createElement('div');
        elemento.className = 'libro-card';

        const disponible = Number(libro.disponible) === 1;

        const estadoHTML = disponible
            ? '<span class="estado-disponible">✓ Disponible</span>'
            : '<span class="estado-prestado">✕ Prestado</span>';

        elemento.innerHTML = `
            <h3>📖 ${escaparHTML(libro.titulo)}</h3>

            <p>
                <strong>Autor:</strong>
                ${escaparHTML(libro.autor)}
            </p>

            <p>
                <strong>Categoría:</strong>
                ${escaparHTML(libro.categoria || 'Sin categoría')}
            </p>

            <p>
                <strong>Estado:</strong>
                ${estadoHTML}
            </p>
        `;

        lista.appendChild(elemento);

    });

}


// ==========================================
// PREPARAR FORMULARIO DE PRÉSTAMOS
// ==========================================

async function prepararPrestamos() {

    try {

        const [usuarios, libros] = await Promise.all([
            solicitarAPI(`${API_USUARIOS}/usuarios`),
            solicitarAPI(`${API_LIBROS}/libros`)
        ]);

        const selectUsuario = document.getElementById('selectUsuario');
        const selectLibro = document.getElementById('selectLibro');

        selectUsuario.innerHTML = '<option value="">Seleccione un usuario</option>';
        selectLibro.innerHTML = '<option value="">Seleccione un libro</option>';

        usuarios.forEach(usuario => {

            const opcion = document.createElement('option');

            opcion.value = usuario.id;
            opcion.textContent = usuario.nombre;

            selectUsuario.appendChild(opcion);

        });

        // Solo mostramos libros disponibles para nuevos préstamos.

        libros.forEach(libro => {

            if (Number(libro.disponible) === 1) {

                const opcion = document.createElement('option');

                opcion.value = libro.id;
                opcion.textContent = libro.titulo;

                selectLibro.appendChild(opcion);

            }

        });

        await consultarPrestamos();

    } catch (error) {
        mostrarMensaje(error.message, 'error');
    }

}


// ==========================================
// REGISTRAR PRÉSTAMOS
// ==========================================

document.getElementById('formPrestamo').addEventListener('submit', async (e) => {

    e.preventDefault();

    const prestamo = {
        usuario_id: Number(document.getElementById('selectUsuario').value),
        libro_id: Number(document.getElementById('selectLibro').value)
    };

    try {

        const resultado = await solicitarAPI(
            `${API_PRESTAMOS}/prestamos`,
            {
                method: 'POST',
                body: JSON.stringify(prestamo)
            }
        );

        mostrarMensaje(resultado.mensaje);

        document.getElementById('formPrestamo').reset();

        await prepararPrestamos();
        await consultarLibros();
        await actualizarPanel();

    } catch (error) {
        mostrarMensaje(error.message, 'error');
    }

});


// ==========================================
// CONSULTAR PRÉSTAMOS
// ==========================================

async function consultarPrestamos() {

    try {

        const prestamos = await solicitarAPI(`${API_PRESTAMOS}/prestamos`);

        const lista = document.getElementById('listaPrestamos');

        lista.innerHTML = '';

        if (prestamos.length === 0) {
            lista.textContent = 'No hay préstamos activos.';
        }

        prestamos.forEach(prestamo => {

            const elemento = document.createElement('div');
            elemento.className = 'registro';

            elemento.innerHTML = `
                <h3>Préstamo #${prestamo.id}</h3>

                <p><strong>Usuario:</strong>
                    ${escaparHTML(prestamo.usuario_nombre)}
                </p>

                <p><strong>Libro:</strong>
                    ${escaparHTML(prestamo.libro_titulo)}
                </p>

                <p><strong>Fecha:</strong>
                    ${new Date(prestamo.fecha_prestamo).toLocaleString('es-EC')}
                </p>

                <p><strong>Estado:</strong> ${escaparHTML(prestamo.estado)}</p>
            `;

            const boton = document.createElement('button');

            boton.textContent = 'Devolver libro';
            boton.className = 'btn-devolver';

            boton.addEventListener('click', () => {
                devolverLibro(prestamo.id);
            });

            elemento.appendChild(boton);

            lista.appendChild(elemento);

        });

    } catch (error) {
        mostrarMensaje(error.message, 'error');
    }

}


// ==========================================
// DEVOLVER LIBROS
// ==========================================

async function devolverLibro(id) {

    const confirmar = confirm('¿Desea devolver este libro?');

    if (!confirmar) {
        return;
    }

    try {

        const resultado = await solicitarAPI(
            `${API_PRESTAMOS}/prestamos/${id}`,
            {
                method: 'DELETE'
            }
        );

        mostrarMensaje(resultado.mensaje);

        // Actualizamos préstamos, libros, historial y estadísticas.

        await consultarPrestamos();
        await consultarLibros();
        await prepararPrestamos();
        await consultarHistorial();
        await actualizarPanel();

    } catch (error) {
        mostrarMensaje(error.message, 'error');
    }

}


// ==========================================
// CONSULTAR HISTORIAL DE DEVOLUCIONES
// ==========================================

async function consultarHistorial() {

    try {

        const historial = await solicitarAPI(
            `${API_PRESTAMOS}/historial`
        );

        const lista = document.getElementById('listaHistorial');

        lista.innerHTML = '';

        if (historial.length === 0) {

            lista.innerHTML = `
                <div class="registro">
                    <p>No existen devoluciones registradas todavía.</p>
                </div>
            `;

            return;
        }

        historial.forEach(devolucion => {

            const elemento = document.createElement('div');
            elemento.className = 'registro';

            elemento.innerHTML = `
                <h3>Devolución #${escaparHTML(devolucion.id)}</h3>

                <p>
                    <strong>Usuario:</strong>
                    ${escaparHTML(devolucion.usuario_nombre)}
                </p>

                <p>
                    <strong>Libro:</strong>
                    ${escaparHTML(devolucion.libro_titulo)}
                </p>

                <p>
                    <strong>Fecha del préstamo:</strong>
                    ${formatearFecha(devolucion.fecha_prestamo)}
                </p>

                <p>
                    <strong>Fecha de devolución:</strong>
                    ${formatearFecha(devolucion.fecha_devolucion)}
                </p>

                <p>
                    <strong>Estado:</strong>
                    <span>Devuelto</span>
                </p>
            `;

            lista.appendChild(elemento);

        });

    } catch (error) {

        mostrarMensaje(
            'No se pudo cargar el historial: ' + error.message,
            'error'
        );

    }

}


// ==========================================
// FORMATEAR FECHAS
// ==========================================

function formatearFecha(fecha) {

    if (!fecha) {
        return 'Fecha no disponible';
    }

    const fechaConvertida = new Date(fecha);

    if (isNaN(fechaConvertida.getTime())) {
        return 'Fecha no válida';
    }

    return fechaConvertida.toLocaleString('es-EC');
}


// ==========================================
// ACTUALIZAR PANEL PRINCIPAL
// ==========================================

async function actualizarPanel() {

    try {

        const [usuarios, libros, prestamos] = await Promise.all([

            solicitarAPI(`${API_USUARIOS}/usuarios`),
            solicitarAPI(`${API_LIBROS}/libros`),
            solicitarAPI(`${API_PRESTAMOS}/prestamos`)

        ]);

        document.getElementById('totalUsuarios').textContent = usuarios.length;

        document.getElementById('totalLibros').textContent = libros.length;

        document.getElementById('totalPrestamos').textContent = prestamos.length;

    } catch (error) {

        mostrarMensaje(
            'No se pudieron actualizar las estadísticas. Verifique los servidores.',
            'error'
        );

    }

}


// ==========================================
// SEGURIDAD: MOSTRAR TEXTO SIN INTERPRETAR HTML
// ==========================================

function escaparHTML(valor) {

    return String(valor ?? '').replace(/[&<>"']/g, caracter => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[caracter]);

}


// ==========================================
// INICIALIZACIÓN
// ==========================================

document.addEventListener('DOMContentLoaded', () => {

    actualizarPanel();

});
