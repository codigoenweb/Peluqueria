import { apiFetch, fetchSesion, eliminarSesion} from './api.js';
import { mostrarToast } from "./miToast.js";
import { AVATAR_POR_DEFECTO,SERVICIO_IMG_POR_DEFECTO, validarImagenUrl } from './validarFoto.js';

document.getElementById('btnLogout').onclick = async () => {
  await eliminarSesion();
  window.location.href = '/';
};

const dialogoCambiarContrasena = document.getElementById('dialogoCambiarContrasena');
document.getElementById('btnAbrirCambiarContrasena').onclick = () => dialogoCambiarContrasena.showModal();
document.getElementById('cerrardialogoCambiarContrasena').onclick = () => dialogoCambiarContrasena.close();

document.getElementById('cambiarContrasenaForm').onsubmit = async (evento) => {
  evento.preventDefault();
  try {
    const respuesta = await apiFetch('/api/autenticacion/cambiar-contrasena', {
      method: 'POST',
      body: JSON.stringify({
        actualContrasena: document.getElementById('actualContrasena').value,
        nuevaContrasena: document.getElementById('nuevaContrasena').value,
      }),
    });
    mostrarToast(respuesta.mensaje,  "info")
    //alert(respuesta.mensaje);
    evento.target.reset();
    dialogoCambiarContrasena.close();
  } catch (error) {
    mostrarToast(error.message,  "error")
    //alert(error.message);
  }
};

let listaServicios = [];
let listaEstilistas = [];
let estilistaEditandoId = null;
let servicioEditandoId = null;

// 0. Gestión de Peluqueras (hasta 5)
const cargarEstilistas = async () => {
  listaEstilistas = await apiFetch('/api/estilistas');
  const listado = document.getElementById('adminListadoEstilistas');
  const agendaSelect = document.getElementById('agendaEstilista');
  const filtradoSelect = document.getElementById('filtrarFranjasHorariasEstilista');
  const btnAgregar = document.getElementById('btnAgregarEstilista');

  btnAgregar.disabled = listaEstilistas.length >= 5;
  btnAgregar.textContent = estilistaEditandoId ? 'Guardar Cambios' : listaEstilistas.length >= 5 ? 'Límite de 5 alcanzado' : '+ Agregar Estilista';

  listado.innerHTML = listaEstilistas
    .map(
      (est) =>{

        const enEdicion = est._id === estilistaEditandoId ? 'item-en-edicion' : '';
        const avatarSrc = est.avatar || AVATAR_POR_DEFECTO;

        return `
        <li class="item-listado ${enEdicion}">
          <div style="display:flex; align-items:center; gap:0.65rem;">
            <img
              src="${avatarSrc}"
              alt="${est.nombre}"
              onerror="this.onerror=null; this.src='${AVATAR_POR_DEFECTO}';"
              style="width:36px; height:36px; border-radius:50%; object-fit:cover;"
            />
            <div>
              <strong>${est.nombre}</strong>
              <div style="font-size:0.78rem; color:var(--texto-atenuado);">${est.especialidad}</div>
            </div>
          </div>
          <div style="display:flex; gap:0.3rem;">
            <button class=" btn-transparente" style="padding: 0.25rem 0.55rem;" data-eliminar-est="${est._id}"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="24px" width="24px" fill="red"><path d="M7,21q-0.82,0-1.41-0.59T5,19V6H4V4H9V3h6V4h5V6H19V19q0,0.82-0.59,1.41T17,21H7ZM17,6H7V19H17V6ZM9,17h2V8H9v9Zm4,0h2V8H13v9ZM7,6V19V6Z"/></svg></button>
            <button  class="btn-transparente" style="padding: 0.25rem 0.4rem; " data-modificar-est="${est._id}"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="24px" width="24px" fill="darkcyan"><path d="M5,21q-0.83,0-1.41-0.59T3,19V5Q3,4.17 3.59,3.59T5,3h8.93l-2,2H5V19H19V12.05l2-2V19q0,0.82-0.59,1.41T19,21H5Zm7-9ZM9,15V10.75l9.18-9.18q0.3-0.3 0.68-0.45q0.38-0.15 0.75-0.15q0.4,0 0.76,0.15q0.36,0.15 0.66,0.45L22.43,3q0.28,0.3 0.43,0.66T23,4.4T22.86,5.14T22.43,5.8L13.25,15H9ZM21.03,4.4L19.63,3l1.4,1.4ZM11,13h1.4l5.8-5.8L17.5,6.5L16.78,5.8L11,11.58V13Zm6.5-6.5L16.78,5.8L17.5,6.5l0.7,0.7L17.5,6.5Z"/></svg></button>
          </div>
      </li> `}).join('');

  listado.querySelectorAll('[data-eliminar-est]').forEach((btn) => {
    btn.onclick = async () => {
      if (!confirm('¿Eliminar esta peluquera y sus horarios libres?')) return;
      try {
        await apiFetch(`/api/estilistas/${btn.dataset.eliminarEst}`, { method: 'DELETE' });
        await cargarEstilistas();
        await cargarFranjasHorarias();
      } catch (error) {
         mostrarToast(error.message, "error");
      }
    };
  });
  listado.querySelectorAll('[data-modificar-est]').forEach((btn) => {
    btn.onclick = async () => {
      try {

        const id = btn.dataset.modificarEst;
        const datos = await apiFetch(`/api/estilistas/${id}`, {method: 'GET'});
        
        
        estilistaEditandoId = id;
        document.getElementById('estNombre').value = datos.nombre;
        document.getElementById('estEspecialidad').value = datos.especialidad;
        document.getElementById('estAvatar').value = datos.avatar;
        document.getElementById('estNombre').focus();

        cargarEstilistas();
        //tomar los datos y ponerlos en los input
      } catch (error) {
        mostrarToast(error.message, "error");
      }
    }
  });

  agendaSelect.innerHTML = listaEstilistas.map((st) => `<option value="${st._id}">${st.nombre}</option>`).join('');
  
  filtradoSelect.innerHTML =
    `<option value="">Todas las peluqueras</option>` +
    listaEstilistas.map((st) => `<option value="${st._id}">${st.nombre}</option>`).join('');
};







document.getElementById('estilistaForm').onsubmit = async (e) => {
  e.preventDefault();

  const btn = document.getElementById('btnAgregarEstilista');
  const textoOriginal = btn.textContent;

  btn.disabled = true;
  btn.textContent = 'Guardando...';

  try {

    const avatarValidado = await validarImagenUrl(
      document.getElementById('estAvatar').value,
      AVATAR_POR_DEFECTO
    );

    const datosAEnviar = {
      nombre: document.getElementById('estNombre').value.trim(),
      especialidad: document.getElementById('estEspecialidad').value.trim(),
      avatar: avatarValidado,
    };

    if (estilistaEditandoId) {
      const respuesta = await apiFetch(`/api/estilistas/${estilistaEditandoId}`, {
        method: 'PUT',
        body: JSON.stringify(datosAEnviar),
      });
      mostrarToast(respuesta.mensaje || 'Estilista actualizado', 'exito');
      estilistaEditandoId = null;
      document.getElementById('btnAgregarEstilista').textContent = '+ Agregar Estilista';
    } else {
      await apiFetch('/api/estilistas', {
        method: 'POST',
        body: JSON.stringify(datosAEnviar),
      });
      mostrarToast('Estilista agregado', 'exito');
    }

    e.target.reset();
    await cargarEstilistas();

  } catch (err) {
    alert(err.message);
  } finally {
   
    // Siempre se ejecuta (haya éxito o error) una vez terminada la espera
    btn.disabled = false;
  }
};











// 1. Servicios
const cargarServicios = async () => {
  listaServicios = await apiFetch('/api/servicios');
  const listado = document.getElementById('adminServicesList');
  const manSelect = document.getElementById('servicioIndividual');

  listado.innerHTML = listaServicios
    .map(
      (s) =>{

        const enEdicion = s._id === servicioEditandoId ? 'item-en-edicion' : '';

        return` <li class="item-listado ${enEdicion}">
          <span><strong>${s.nombre}</strong> — $${s.precio.toLocaleString()} (${s.modulos} mód. / ${s.modulos * 30} min)</span>
          <div style="display:flex; gap:0.3rem;">
            <button class="btn-transparente" style="padding: 0.25rem 0.4rem;" data-eliminar-servicio="${s._id}"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="24px" width="24px" fill="red"><path d="M7,21q-0.82,0-1.41-0.59T5,19V6H4V4H9V3h6V4h5V6H19V19q0,0.82-0.59,1.41T17,21H7ZM17,6H7V19H17V6ZM9,17h2V8H9v9Zm4,0h2V8H13v9ZM7,6V19V6Z"/></svg></button>
            <button class="btn-transparente" style="padding: 0.25rem 0.4rem; " data-modificar-servicio="${s._id}"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="24px" width="24px" fill="darkcyan"><path d="M5,21q-0.83,0-1.41-0.59T3,19V5Q3,4.17 3.59,3.59T5,3h8.93l-2,2H5V19H19V12.05l2-2V19q0,0.82-0.59,1.41T19,21H5Zm7-9ZM9,15V10.75l9.18-9.18q0.3-0.3 0.68-0.45q0.38-0.15 0.75-0.15q0.4,0 0.76,0.15q0.36,0.15 0.66,0.45L22.43,3q0.28,0.3 0.43,0.66T23,4.4T22.86,5.14T22.43,5.8L13.25,15H9ZM21.03,4.4L19.63,3l1.4,1.4ZM11,13h1.4l5.8-5.8L17.5,6.5L16.78,5.8L11,11.58V13Zm6.5-6.5L16.78,5.8L17.5,6.5l0.7,0.7L17.5,6.5Z"/></svg></button>
      </div>
    </li>`
      }).join('');

  manSelect.innerHTML = listaServicios
    .map((s) => `<option value="${s._id}">${s.nombre} (${s.modulos * 30} min - $${s.precio})</option>`)
    .join('');

  listado.querySelectorAll('[data-eliminar-servicio]').forEach((btn) => {
    btn.onclick = async () => {
      await apiFetch(`/api/servicios/${btn.dataset.eliminarServicio}`, { method: 'DELETE' });
      cargarServicios();
    };
  });

  listado.querySelectorAll('[data-modificar-servicio]').forEach((btn) => {
      btn.onclick = () => {
        const id = btn.dataset.modificarServicio;
        const srv = listaServicios.find((item) => item._id === id);
        if (!srv) return;

        servicioEditandoId = id;
        document.getElementById('srvNombre').value = srv.nombre;
        document.getElementById('srvDesc').value = srv.descripcion || '';
        document.getElementById('srvPrecio').value = srv.precio;
        document.getElementById('srvModulos').value = srv.modulos;
        document.getElementById('srvImagen').value = srv.imagen || '';

        const form = document.getElementById('servicioForm');
        form.querySelector('button[type="submit"]').textContent = 'Actualizar Servicio';
        form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

        cargarServicios();
      };
  });
};

document.getElementById('servicioForm').onsubmit = async (e) => {
  e.preventDefault();

  const imagenValidada = await validarImagenUrl(
    document.getElementById('srvImagen').value,
    SERVICIO_IMG_POR_DEFECTO
  );

  const datosAEnviar = {
    nombre: document.getElementById('srvNombre').value.trim(),
    descripcion: document.getElementById('srvDesc').value.trim(),
    precio: Number(document.getElementById('srvPrecio').value),
    modulos: Number(document.getElementById('srvModulos').value),
    imagen: imagenValidada,
  };

  try {
    if (servicioEditandoId) {
      await apiFetch(`/api/servicios/${servicioEditandoId}`, {
        method: 'PUT',
        body: JSON.stringify(datosAEnviar),
      });
      mostrarToast('Servicio actualizado', 'exito');
      servicioEditandoId = null;
      e.target.querySelector('button[type="submit"]').textContent = 'Guardar Servicio';
    } else {
      await apiFetch('/api/servicios', {
        method: 'POST',
        body: JSON.stringify(datosAEnviar),
      });
      mostrarToast('Servicio creado', 'exito');
    }

    e.target.reset();
    await cargarServicios();
  } catch (error) {
    mostrarToast(error.message, 'error');
  }
};

// 2. Horarios por Peluquera
const cargarFranjasHorarias = async () => {
  const estilistasFiltradas = document.getElementById('filtrarFranjasHorariasEstilista').value;
  const query = estilistasFiltradas ? `?estilistaId=${estilistasFiltradas}` : '';
  const horarios = await apiFetch(`/api/reservas/franjas-horarias${query}`);

  const contenedor = document.getElementById('contenedorFranjas');
  const horariosIndividuales = document.getElementById('horariosIndividuales');

  contenedor.innerHTML = horarios
    .map((s) => {
      const estNombre = s.estilistaId?.nombre || 'Peluquera';
      return `
      <span class="horario-franja ${s.disponible ? 'horario-disponible' : 'horario-ocupado'}">
        [${estNombre}] ${s.fecha} ${s.hora}
        ${s.disponible ? `<button style="border:none;background:none;cursor:pointer;color:#be123c;" data-eliminar-horario="${s._id}">✕</button>` : '(Ocupado)'}
      </span>
    `;
    })
    .join('');

  contenedor.querySelectorAll('[data-eliminar-horario]').forEach((btn) => {
    btn.onclick = async () => {
      await apiFetch(`/api/reservas/franjas-horarias/${btn.dataset.eliminarHorario}`, { method: 'DELETE' });
      cargarFranjasHorarias();
    };
  });

  const todasLasFranjas = await apiFetch('/api/reservas/franjas-horarias');
  const franjasDisponibles = todasLasFranjas.filter((s) => s.disponible);
  horariosIndividuales.innerHTML = franjasDisponibles
    .map((s) => `<option value="${s._id}">${s.estilistaId?.nombre || ''} | ${s.fecha} - ${s.hora} hs</option>`)
    .join('');
};

document.getElementById('filtrarFranjasHorariasEstilista').onchange = cargarFranjasHorarias;

document.getElementById('agendaFormulario').onsubmit = async (evento) => {
  evento.preventDefault();
  const datosAEnviar = {
    estilistaId: document.getElementById('agendaEstilista').value,
    fecha: document.getElementById('agendaFecha').value,
    horaInicio: document.getElementById('agendaInicio').value,
    horaFin: document.getElementById('agendaFin').value,
  };
  try {

    const res = await apiFetch('/api/reservas/franjas-horarias/generar', {
      method: 'POST',
      body: JSON.stringify(datosAEnviar),
    });

    alert(res.mensaje);
    cargarFranjasHorarias();
  } catch (err) {
    alert(err.message);
  }
};

// 3. Turno manual
document.getElementById('reservaManualForm').onsubmit = async (e) => {
  e.preventDefault();
  const srv = listaServicios.find((s) => s._id === document.getElementById('servicioIndividual').value);
  const datosAEnviar = {
    clienteManual: document.getElementById('clienteManual').value,
    horaInicioId: document.getElementById('horariosIndividuales').value,
    servicios: [srv],
  };
  try {
    await apiFetch('/api/reservas', { method: 'POST', body: JSON.stringify(datosAEnviar) });
    e.target.reset();
    cargarFranjasHorarias();
    cargarReservas();
  } catch (error) {
    mostrarToast(error.message, "error")
    //alert(error.message);
  }
};

// 4. Listar turnos
const cargarReservas = async () => {
  const reservas = await apiFetch('/api/reservas');

  const tbody = document.getElementById('tablaReservas');

  if (reservas.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8">No hay turnos registrados aún.</td></tr>`;
    return;
  }

  tbody.innerHTML = reservas
    .map(
      (b) => `
    <tr>
      <td><strong>${b.clienteNombre}</strong><br><small>${b.clienteEmail}</small></td>
      <td><strong>${b.estilistaNombre}</strong></td>
      <td>${b.fecha} a las <strong>${b.horaInicio} hs</strong></td>
      <td>${b.duracionMinutos} min</td>
      <td>${b.servicios.map((s) => s.nombre).join(', ')}</td>
      <td>$${b.totalPrecio.toLocaleString()}</td>
      <td><span class="etiqueta status-${b.estado}">${b.estado.toUpperCase()}</span></td>
      <td style="display:flex; gap:0.4rem;">
        ${b.estado === 'pendiente' ? `<button class="btn btn-exitoso" data-confirm="${b._id}">Confirmar</button>` : ''}
        ${b.estado !== 'anulado' ? `<button class="btn btn-eliminar" data-cancel="${b._id}">Anular</button>` : '—'}
      </td>
    </tr>
  `
    )
    .join('');

  tbody.querySelectorAll('[data-confirm]').forEach((btn) => {
    btn.onclick = async () => {
      await apiFetch(`/api/reservas/${btn.dataset.confirm}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ estado: 'confirmado' }),
      });
      cargarReservas();
    };
  });

  tbody.querySelectorAll('[data-cancel]').forEach((btn) => {
    btn.onclick = async () => {
      await apiFetch(`/api/reservas/${btn.dataset.cancel}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ estado: 'anulado' }),
      });
      cargarFranjasHorarias();
      cargarReservas();
    };
  });
};

// Inicializar
(async () => {
  const usuarioActual = await fetchSesion();

  if (!usuarioActual || usuarioActual.rol !== 'titular') {
    window.location.href = '/';
    return;
  }
  await cargarEstilistas();
  await cargarServicios();
  await cargarFranjasHorarias();
  await cargarReservas();
})();
