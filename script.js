// ==========================================
// 1. BASE DE DATOS DE ESTUDIANTES
// ==========================================
const ESTUDIANTES = [
    "Nicolas", "Jhan Franco", "Andy", "Juan", "Leo", 
    "Geral", "Angely", "Gia", "Jhoaziño", "Ariana", 
    "Ivon", "Gustavo", "Jhosua", "Jesus", "Anthony", 
    "Mayra", "Cielo"
];

let appData = JSON.parse(localStorage.getItem('ecoComputo_Data')) || {
    historial: {}, 
    historialGlobal: {}, 
    colaPendientes: [...ESTUDIANTES] 
};

// ==========================================
// 2. INTERACTIVIDAD DE LA PORTADA
// ==========================================
document.getElementById('btn-ingresar').addEventListener('click', () => {
    document.getElementById('pantalla-portada').classList.add('hidden');
    document.getElementById('app-principal').classList.remove('hidden');
    inicializarAplicacion();
});

// ==========================================
// 3. GENERADOR DE MARTES HASTA FIN DE AÑO
// ==========================================
function generarMartesDelAño() {
    const listaMartes = [];
    const fechaActual = new Date();
    const añoActual = fechaActual.getFullYear();
    
    let f = new Date(fechaActual.getTime());
    
    while (f.getDay() !== 2) { 
        f.setDate(f.getDate() + 1);
    }
    
    while (f.getFullYear() === añoActual) {
        const mes = String(f.getMonth() + 1).padStart(2, '0');
        const dia = String(f.getDate()).padStart(2, '0');
        const fechaFormateada = `${f.getFullYear()}-${mes}-${dia}`;
        
        listaMartes.push({
            valor: fechaFormateada,
            texto: f.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
        });
        
        f.setDate(f.getDate() + 7);
    }
    return listaMartes;
}

// ==========================================
// 4. LÓGICA DE ROLES (2 POR SECCIÓN)
// ==========================================
function extraerAlumnosParaRol(cantidad) {
    let asignados = [];
    for (let i = 0; i < cantidad; i++) {
        if (appData.colaPendientes.length === 0) {
            appData.colaPendientes = [...ESTUDIANTES]; 
        }
        const indexAleatorio = Math.floor(Math.random() * appData.colaPendientes.length);
        const removido = appData.colaPendientes.splice(indexAleatorio, 1)[0];
        asignados.push(removido);
    }
    return asignados;
}

function realizarSorteo() {
    const fechaSeleccionada = document.getElementById('select-fecha').value;

    if (!fechaSeleccionada) {
        alert("Selecciona una fecha válida.");
        return;
    }

    if (appData.historial[fechaSeleccionada]) {
        if (!confirm("Ya existen estudiantes asignados. ¿Deseas cambiarlos?")) {
            return;
        }
        restarEstadisticasAnteriores(fechaSeleccionada);
    }

    const rol1 = extraerAlumnosParaRol(2);
    const rol2 = extraerAlumnosParaRol(2);
    const rol3 = extraerAlumnosParaRol(2);

    appData.historial[fechaSeleccionada] = { carpetas: rol1, limpiar: rol2, trapear: rol3 };

    [...rol1, ...rol2, ...rol3].forEach(alumno => {
        appData.historialGlobal[alumno] = (appData.historialGlobal[alumno] || 0) + 1;
    });

    guardarDatos();
    actualizarVista(fechaSeleccionada);
}

// ==========================================
// NOUVEAU: REINICIAR EL DÍA SELECCIONADO
// ==========================================
function reiniciarDiaSeleccionado() {
    const fechaSeleccionada = document.getElementById('select-fecha').value;

    if (!appData.historial[fechaSeleccionada]) {
        alert("Este día ya está vacío, no hay nada que reiniciar.");
        return;
    }

    if (confirm(`¿Estás seguro de que deseas vaciar el sorteo del martes (${fechaSeleccionada})? Los alumnos volverán a la bolsa de pendientes.`)) {
        
        // 1. Devolver los alumnos de este sorteo a la cola de pendientes para que puedan volver a salir sorteados
        const asignados = appData.historial[fechaSeleccionada];
        const alumnosAAgregar = [...asignados.carpetas, ...asignados.limpiar, ...asignados.trapear];
        
        alumnosAAgregar.forEach(alumno => {
            if (!appData.colaPendientes.includes(alumno)) {
                appData.colaPendientes.push(alumno);
            }
        });

        // 2. Restar las estadísticas globales
        restarEstadisticasAnteriores(fechaSeleccionada);

        // 3. Borrar el registro de la fecha del historial
        delete appData.historial[fechaSeleccionada];

        // 4. Guardar y refrescar la vista en pantalla
        guardarDatos();
        actualizarVista(fechaSeleccionada);
    }
}

// ==========================================
// 5. REFRESH DE LA INTERFAZ
// ==========================================
function actualizarVista(fechaKey) {
    const registro = appData.historial[fechaKey];
    
    const boxCarpetas = document.getElementById('grupo-carpetas');
    const boxLimpiar = document.getElementById('grupo-limpiar');
    const boxTrapear = document.getElementById('grupo-trapear');

    boxCarpetas.innerHTML = "";
    boxLimpiar.innerHTML = "";
    boxTrapear.innerHTML = "";

    if (registro) {
        registro.carpetas.forEach(a => boxCarpetas.innerHTML += `<li><i class="fas fa-check text-cyan"></i> ${a}</li>`);
        registro.limpiar.forEach(a => boxLimpiar.innerHTML += `<li><i class="fas fa-check text-pink"></i> ${a}</li>`);
        registro.trapear.forEach(a => boxTrapear.innerHTML += `<li><i class="fas fa-check text-yellow"></i> ${a}</li>`);
    } else {
        const vacio = `<li style="color:var(--text-muted); font-size:0.9rem;"><i class="fas fa-clock"></i> Pendiente de asignación</li>`;
        boxCarpetas.innerHTML = vacio; boxLimpiar.innerHTML = vacio; boxTrapear.innerHTML = vacio;
    }

    renderizarEstadisticas();
    renderizarHistorialLateral();
}

function renderizarEstadisticas() {
    const contenedor = document.getElementById('panel-stats');
    contenedor.innerHTML = "";

    const valores = Object.values(appData.historialGlobal);
    const maximo = valores.length > 0 ? Math.max(...valores) : 1;

    ESTUDIANTES.forEach(alumno => {
        const tareas = appData.historialGlobal[alumno] || 0;
        const pct = (tareas / maximo) * 100;

        contenedor.innerHTML += `
            <div class="stat-row">
                <div class="stat-info">
                    <span>${alumno}</span>
                    <strong>${tareas} veces</strong>
                </div>
                <div class="progress-bg">
                    <div class="progress-fill" style="width: ${pct}%"></div>
                </div>
            </div>
        `;
    });
}

function renderizarHistorialLateral() {
    const contenedor = document.getElementById('lista-historial-permanente');
    contenedor.innerHTML = "";
    const fechas = Object.keys(appData.historial).sort();

    if(fechas.length === 0) {
        contenedor.innerHTML = `<p style="font-size:0.8rem;color:var(--text-muted);text-align:center;padding:10px;">Sin registros.</p>`;
        return;
    }

    fechas.forEach(f => {
        const fObj = new Date(f + "T00:00:00");
        const stringVisible = fObj.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
        
        const item = document.createElement('div');
        item.className = 'historial-item';
        item.innerHTML = `<span><i class="fas fa-calendar-check text-cyan"></i> Martes, ${stringVisible}</span>`;
        item.onclick = () => {
            document.getElementById('select-fecha').value = f;
            actualizarVista(f);
        };
        contenedor.appendChild(item);
    });
}

// ==========================================
// 6. FUNCIONES DE CARGA Y RESPALDO
// ==========================================
function inicializarAplicacion() {
    const combo = document.getElementById('select-fecha');
    combo.innerHTML = "";

    const listaMartes = generarMartesDelAño();
    listaMartes.forEach(m => {
        const opt = document.createElement('option');
        opt.value = m.valor;
        opt.textContent = m.texto.toUpperCase();
        combo.appendChild(opt);
    });

    combo.addEventListener('change', (e) => actualizarVista(e.target.value));

    const boxTotal = document.getElementById('lista-total');
    boxTotal.innerHTML = "";
    ESTUDIANTES.forEach(est => {
        boxTotal.innerHTML += `<span class="student-tag"><i class="fas fa-user"></i> ${est}</span>`;
    });

    if (listaMartes.length > 0) {
        combo.value = listaMartes[0].valor;
        actualizarVista(listaMartes[0].valor);
    }
}

function restarEstadisticasAnteriores(fechaKey) {
    const datosViejos = appData.historial[fechaKey];
    if (datosViejos) {
        [...datosViejos.carpetas, ...datosViejos.limpiar, ...datosViejos.trapear].forEach(alumno => {
            if (appData.historialGlobal[alumno]) appData.historialGlobal[alumno]--;
        });
    }
}

function guardarDatos() {
    localStorage.setItem('ecoComputo_Data', JSON.stringify(appData));
}

function descargarCSV() {
    let csv = "data:text/csv;charset=utf-8,Fecha,Rol 1 (Carpetas),Rol 2 (Limpiar),Rol 3 (Trapear)\n";
    Object.keys(appData.historial).sort().forEach(f => {
        const d = appData.historial[f];
        csv += `${f},"${d.carpetas.join(" - ")}","${d.limpiar.join(" - ")}","${d.trapear.join(" - ")}"\n`;
    });
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csv));
    link.setAttribute("download", "Reporte_Limpieza.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

document.getElementById('btn-repartir').addEventListener('click', realizarSorteo);
document.getElementById('btn-reiniciar-dia').addEventListener('click', reiniciarDiaSeleccionado);
document.getElementById('btn-descargar').addEventListener('click', descargarCSV);
