
// ==========================================
// 1. CONEXIÓN CON SUPABASE
// ==========================================

const SUPABASE_URL = "https://ihsxautthaymkigrmuca.supabase.co";
const SUPABASE_KEY = "sb_publishable_T3qiKiSSqzQy_AKYDKh3Lg_7KrJvTbT";

const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);


// ==========================================
// 2. ELEMENTOS DEL HTML
// ==========================================

const login = document.getElementById("login");
const portal = document.getElementById("portal");

const formLogin = document.getElementById("formLogin");
const operacion = document.getElementById("operacion");

const materias = document.getElementById("materias");
const alumnos = document.getElementById("alumnos");

const tabla = document.getElementById("tablaCalificaciones");

const mensaje = document.getElementById("mensaje");
const mensajeLogin = document.getElementById("mensajeLogin");

const campos = [
    "parcial_1",
    "parcial_2",
    "parcial_3",
    "promedio",
    "final",
    "extraordinario"
];


// ==========================================
// 3. INICIAR SESIÓN
// ==========================================

formLogin.addEventListener("submit", async function(event) {

    event.preventDefault();

    const correo = document.getElementById("correo").value;
    const password = document.getElementById("password").value;

    mensajeLogin.textContent = "Iniciando sesión...";

    const { data, error } = await db.auth.signInWithPassword({
        email: correo,
        password: password
    });

    if (error) {
        mensajeLogin.textContent = error.message;
        return;
    }

    formLogin.reset();
    mensajeLogin.textContent = "";

    await mostrarPortal();

});


// ==========================================
// 4. CERRAR SESIÓN
// ==========================================

document.getElementById("btnSalir")
    .addEventListener("click", async function() {

        const { error } = await db.auth.signOut();

        if (error) {
            mensaje.textContent = error.message;
            return;
        }

        tabla.replaceChildren();
        materias.replaceChildren();
        alumnos.replaceChildren();

        portal.hidden = true;
        login.hidden = false;

    });


// ==========================================
// 5. MOSTRAR PORTAL
// ==========================================

async function mostrarPortal() {

    login.hidden = true;
    portal.hidden = false;

    mensaje.textContent = "";

    await cargarMaterias();
    await cargarAlumnos();
    await cambiarOperacion();

}


// ==========================================
// 6. CARGAR MATERIAS
// ==========================================

async function cargarMaterias() {

    const { data, error } = await db
        .from("materias")
        .select("*")
        .order("id");

    if (error) {
        mensaje.textContent = error.message;
        return;
    }

    materias.replaceChildren();

    for (const materia of data) {

        const opcion = document.createElement("option");

        opcion.value = materia.id;
        opcion.textContent = materia.nombre;

        materias.appendChild(opcion);

    }

}


// ==========================================
// 7. CARGAR ALUMNOS
// ==========================================

async function cargarAlumnos() {

    const { data, error } = await db
        .from("alumnos")
        .select("*")
        .order("id");

    if (error) {
        mensaje.textContent = error.message;
        return;
    }

    alumnos.replaceChildren();

    for (const alumno of data) {

        const opcion = document.createElement("option");

        opcion.value = alumno.id;
        opcion.textContent = alumno.nombre;

        alumnos.appendChild(opcion);

    }

}


// ==========================================
// 8. CAMBIAR ENTRE CAPTURA Y CONSULTA
// ==========================================

operacion.addEventListener("change", cambiarOperacion);

materias.addEventListener("change", cargarTabla);
alumnos.addEventListener("change", cargarTabla);


async function cambiarOperacion() {

    const captura = operacion.value === "captura";

    document.getElementById("selectorMateria").hidden = !captura;

    document.getElementById("selectorAlumno").hidden = captura;

    document.getElementById("encabezado").textContent =
        captura ? "Alumno" : "Materia";

    await cargarTabla();

}


// ==========================================
// 9. CONSULTAR CALIFICACIONES
// ==========================================

let numeroConsulta = 0;

async function cargarTabla() {

    const consultaActual = ++numeroConsulta;

    const captura = operacion.value === "captura";

    tabla.replaceChildren();

    const identificador = captura
        ? materias.value
        : alumnos.value;

    if (!identificador) {
        mensaje.textContent = "No hay datos disponibles.";
        return;
    }

    mensaje.textContent = "Cargando calificaciones...";

    let consulta = db
        .from("calificaciones")
        .select(`
            *,
            alumnos(nombre),
            materias(nombre)
        `);

    if (captura) {

        consulta = consulta
            .eq("materia_id", Number(identificador))
            .order("alumno_id");

    } else {

        consulta = consulta
            .eq("alumno_id", Number(identificador))
            .order("materia_id");

    }

    const { data, error } = await consulta;

    if (consultaActual !== numeroConsulta || portal.hidden) {
        return;
    }

    if (error) {
        mensaje.textContent = error.message;
        return;
    }

    generarTabla(data, captura);

    mensaje.textContent = data.length
        ? ""
        : "No se encontraron calificaciones.";

}


// ==========================================
// 10. GENERAR TABLA HTML
// ==========================================

function generarTabla(datos, captura) {

    tabla.replaceChildren();

    for (const registro of datos) {

        const fila = document.createElement("tr");

        // Primera columna: alumno o materia

        const celdaNombre = document.createElement("td");

        celdaNombre.textContent = captura
            ? registro.alumnos?.nombre ?? ""
            : registro.materias?.nombre ?? "";

        fila.appendChild(celdaNombre);


        // Columnas de calificaciones

        for (const campo of campos) {

            const celda = document.createElement("td");

            if (campo === "promedio") {

                celda.textContent = calcularPromedio(registro);

            } else if (captura) {

                const input = document.createElement("input");

                input.type = "number";
                input.step = "any";

                input.value = registro[campo] ?? "";

                input.addEventListener("change", async function() {

                    const valorAnterior = registro[campo];

                    const valor = input.value === ""
                        ? null
                        : Number(input.value);

                    input.disabled = true;

                    const guardado = await guardarCalificacion(
                        registro.id,
                        campo,
                        valor
                    );

                    if (guardado) {

                        registro[campo] = valor;

                        fila.cells[4].textContent =
                            calcularPromedio(registro);

                    } else {

                        input.value = valorAnterior ?? "";

                    }

                    input.disabled = false;

                });

                celda.appendChild(input);

            } else {

                celda.textContent = registro[campo] ?? "";

            }

            fila.appendChild(celda);

        }

        tabla.appendChild(fila);

    }

}


// ==========================================
// 11. GUARDAR CALIFICACIÓN
// ==========================================

async function guardarCalificacion(id, campo, valor) {

    mensaje.textContent = "Guardando...";

    const { data, error } = await db
        .from("calificaciones")
        .update({
            [campo]: valor
        })
        .eq("id", id)
        .select("id")
        .single();

    if (error) {

        mensaje.textContent =
            "Error al guardar: " + error.message;

        return false;

    }

    mensaje.textContent = "Calificación guardada correctamente.";

    return true;

}


// ==========================================
// 12. CÁLCULO DEL PROMEDIO
// ==========================================

function calcularPromedio(registro) {

    // Aquí escribirás tu propia fórmula.
    //
    // registro.parcial_1
    // registro.parcial_2
    // registro.parcial_3
    // registro.final
    // registro.extraordinario

    return "";

}


// ==========================================
// 13. RECUPERAR SESIÓN
// ==========================================

async function comprobarSesion() {

    const { data, error } = await db.auth.getSession();

    if (error) {
        mensajeLogin.textContent = error.message;
        return;
    }

    if (data.session) {
        await mostrarPortal();
    }

}

comprobarSesion();
