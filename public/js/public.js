import { apiFetch, obtenerSesion, configurarSesion, fetchSesion, eliminarSesion } from './api.js';
import { mostrarToast } from "./miToast.js";

let servicios = [];
let estilistas = [];
let todasFranjasHorarias = [];
let serviciosSolicitados = JSON.parse(localStorage.getItem('aurora_pedido') || '[]');

let estilistaSeleccionadaId = null;
let fechaSeleccionada = null;
let franjaHorariaSeleccionadaId = null;

// Modos del modal Autenticacion: 'login' | 'registrar' | 'verificar' | 'olvideContrasena' | 'restablecer'
let modoAutenticacion = 'login';

// Elementos DOM
const navAcciones = document.getElementById('navAcciones');
const contenedorServicios = document.getElementById('contenedorServicios');
const listaSolicitada = document.getElementById('listaSolicitada');
const duracionTotalEl = document.getElementById('duracionTotal');
const precioTotalEl = document.getElementById('precioTotal');
const contenedorEstilistas = document.getElementById('contenedorEstilistas');
const contenedorBotonesFecha = document.getElementById('fechaButtonsContenedor');
const contenedorBotonesHora = document.getElementById('horaButtonsContenedor');
const miSeccionReservas = document.getElementById('reservas');
const miTablaReservas = document.getElementById('miTablaReservas');

// Modales
const dialogoAutenticacion = document.getElementById('autenticacionDialog');
const formularioAutenticacion = document.getElementById('autenticacionForm');
const cambiarContrasenaDialogo= document.getElementById('cambiarContrasenaDialog');

// Helper para obtener fechas locales: Hoy (0), Mañana (1), En 2 días (2)
const construirDiasSiguientes = () => {
  const labels = ['Hoy', 'Mañana', 'En 2 días'];
  const days = [];
  for (let i = 0; i < 3; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    days.push({
      label: labels[i],
      dateStr: `${yyyy}-${mm}-${dd}`,
      shortDate: `${dd}/${mm}`,
    });
  }
  return days;
};

const diasSiguientes = construirDiasSiguientes();
fechaSeleccionada = diasSiguientes[0].dateStr;

// Navbar
const renderizarNavegacion = () => {
  //Vamos a ver si hay o no sesión. Pueden suceder 2 respuestas, hay o no hay. Si hay puede ser usuario comun o titular
  const usuario = obtenerSesion();

   // const usuario ="";
  // const usuario = {nombre:"Juan", rol:"titular"}
  //const usuario = {nombre:"Juan", rol:"usuario"}
  if (!usuario) {
    //No hay sesión abierta
    navAcciones.innerHTML = `<button class="btn btn-outline" popovertarget="studioInfoPopover">📍 Info</button><button class="btn btn-primario" id="abrirBotonAutenticacion">Ingresar / Registrarse</button>`;
    document.getElementById('abrirBotonAutenticacion').onclick = () => {
      setModoAutenticacion('login');
      dialogoAutenticacion.showModal();
    };
    miSeccionReservas.style.display = 'none';
  } else {
    // Si hay . En este caso puede ser un usuario comun o el titular de la página.
    navAcciones.innerHTML = `
      <span style="font-size: 0.9rem; font-weight: 600;">Hola, ${usuario.nombre}</span>
      ${usuario.rol === 'titular' ? `<a href="/admin.html" class="btn btn-primario">Panel Admin</a>` : ''}
      <button class="btn btn-outline" id="abrirCambiarPassBtn">Cambiar Clave</button>
      <button class="btn btn-outline" id="logoutBtn">Salir</button>
    `;
    document.getElementById('abrirCambiarPassBtn').onclick = () => cambiarContrasenaDialogo.showModal();
    document.getElementById('logoutBtn').onclick = async () => {
      await eliminarSesion();
      renderizarNavegacion();
    };
    cargarMisReservas();
  }
};

// Cargar Servicios
const cargarServicios = async () => {
  servicios = await apiFetch('/api/servicios');
  contenedorServicios.innerHTML = servicios
    .map(
      (srv) => `
    <article class="tarjeta-vidriada tarjeta-servicio">
      <div>
        <img src="${srv.imagen}" alt="${srv.nombre}" />
        <h3>${srv.nombre}</h3>
        <p style="font-size: 0.84rem; color: var(--texto-atenuado); margin-top: 0.3rem;">${srv.descripcion}</p>
      </div>
      <div>
        <div class="servicio-info">
          <span class="etiqueta etiqueta-tiempo">⏱ ${srv.modulos * 30} min (${srv.modulos} mód.)</span>
          <span class="etiqueta etiqueta-precio">$${srv.precio.toLocaleString()}</span>
        </div>
        <button class="btn btn-outline" style="width: 100%; justify-content: center;" data-agregar="${srv._id}">
          + Agregar a mi lista
        </button>
      </div>
    </article>
  `
    )
    .join('');

  contenedorServicios.querySelectorAll('[data-agregar]').forEach((btn) => {
    btn.onclick = () => {
      const srv = servicios.find((s) => s._id === btn.dataset.agregar);
      serviciosSolicitados.push({ ...srv, uid: Date.now() + Math.random() });
      guardarYRenderizarPedido();
    };
  });
};

const guardarYRenderizarPedido = () => {
  localStorage.setItem('aurora_pedido', JSON.stringify(serviciosSolicitados));

  if (serviciosSolicitados.length === 0) {
    listaSolicitada.innerHTML = `<li style="color: var(--texto-atenuado); font-size: 0.84rem;">Tu lista está vacía. Selecciona servicios del catálogo.</li>`;
  } else {
    listaSolicitada.innerHTML = serviciosSolicitados
      .map(
        (item) => `
      <li class="item-listado">
        <div>
          <strong>${item.nombre}</strong>
          <div style="font-size: 0.78rem; color: var(--texto-atenuado);">${item.modulos * 30} min • $${item.precio.toLocaleString()}</div>
        </div>
        <button class="btn btn-eliminar" style="padding: 0.25rem 0.55rem;" data-eliminar="${item.uid}">✕</button>
      </li>
    `
      )
      .join('');

    listaSolicitada.querySelectorAll('[data-eliminar]').forEach((btn) => {
      btn.onclick = () => {
        serviciosSolicitados = serviciosSolicitados.filter((i) => String(i.uid) !== btn.dataset.eliminar);
        guardarYRenderizarPedido();
      };
    });
  }

  const totalModulos = serviciosSolicitados.reduce((acc, s) => acc + s.modulos, 0);
  const totalPrecio = serviciosSolicitados.reduce((acc, s) => acc + s.precio, 0);

  duracionTotalEl.textContent = totalModulos * 30;
  precioTotalEl.textContent = totalPrecio.toLocaleString();
};

// Renderizar selector de Peluqueras (hasta 5)
const renderizarEstilistas = () => {
  if (estilistas.length === 0) {
    contenedorEstilistas.innerHTML = `<span style="font-size:0.84rem; color:var(--texto-atenuado);">No hay peluqueras configuradas aún.</span>`;
    return;
  }

  if (!estilistaSeleccionadaId || !estilistas.some((s) => s._id === estilistaSeleccionadaId)) {
    estilistaSeleccionadaId = estilistas[0]._id;
  }

  contenedorEstilistas.innerHTML = estilistas
    .map(
      (st) => `
    <button type="button" class="estilista-btn ${st._id === estilistaSeleccionadaId ? 'activo' : ''}" data-estilista="${st._id}">
      <img src="${st.avatar}" alt="${st.nombre}" />
      <strong>${st.nombre}</strong>
      <span>${st.especialidad}</span>
    </button>
  `
    )
    .join('');

  contenedorEstilistas.querySelectorAll('[data-estilista]').forEach((btn) => {
    btn.onclick = () => {
      estilistaSeleccionadaId = btn.dataset.estilista;
      franjaHorariaSeleccionadaId = null;
      renderizarEstilistas();
      renderizarBotonesHoras();
    };
  });
};

// Renderizar botones de Fechas: Hoy, Mañana, En 2 días
const renderizarBotonesFecha = () => {
  contenedorBotonesFecha.innerHTML = diasSiguientes
    .map(
      (d) => `
    <button type="button" class="fecha-btn ${d.dateStr === fechaSeleccionada ? 'activo' : ''}" data-fecha="${d.dateStr}">
      <span class="etiqueta-dia">${d.label}</span>
      <span class="dia-mes">${d.shortDate}</span>
    </button>
  `
    )
    .join('');

  contenedorBotonesFecha.querySelectorAll('[data-fecha]').forEach((btn) => {
    btn.onclick = () => {
      fechaSeleccionada = btn.dataset.fecha;
      franjaHorariaSeleccionadaId = null;
      renderizarBotonesFecha();
      renderizarBotonesHoras();
    };
  });
};

// Renderizar botones de Horarios Disponibles individualizados por peluquera y día
const renderizarBotonesHoras = () => {
  if (!estilistaSeleccionadaId || !fechaSeleccionada) {
    contenedorBotonesHora.innerHTML = `<span style="font-size:0.82rem; color:var(--texto-atenuado); grid-column:1/-1;">Selecciona peluquera y fecha.</span>`;
    return;
  }


  const filtrado = todasFranjasHorarias.filter((s) => {
    const estId = typeof s.estilistaId === 'object' ? s.estilistaId._id : s.estilistaId;
    return estId === estilistaSeleccionadaId && s.fecha === fechaSeleccionada && s.disponible;
  });

  if (filtrado.length === 0) {
    contenedorBotonesHora.innerHTML = `<span style="font-size:0.82rem; color:var(--texto-atenuado); grid-column:1/-1;">Sin horarios disponibles para esta profesional en este día.</span>`;
    return;
  }

  contenedorBotonesHora.innerHTML = filtrado
    .map(
      (s) => `
    <button type="button" class="hora-btn ${s._id === franjaHorariaSeleccionadaId ? 'activo' : ''}" data-franja="${s._id}">
      ${s.hora} hs
    </button>
  `
    )
    .join('');

  contenedorBotonesHora.querySelectorAll('[data-franja]').forEach((btn) => {
    btn.onclick = () => {
      franjaHorariaSeleccionadaId = btn.dataset.franja;
      renderizarBotonesHoras();
    };
  });
};

const cargarEstilistasYHorarios = async () => {
  [estilistas, todasFranjasHorarias] = await Promise.all([
    apiFetch('/api/estilistas'),
    apiFetch('/api/reservas/franjas-horarias'),
  ]);
  renderizarEstilistas();
  renderizarBotonesFecha();
  renderizarBotonesHoras();
};

const cargarMisReservas = async () => {
  const usuario = obtenerSesion();
  if (!usuario) return;

  miSeccionReservas.style.display = 'block';
  const reservas = await apiFetch('/api/reservas');

  if (reservas.length === 0) {
    miTablaReservas.innerHTML = `<tr><td colspan="7">Aún no has registrado ningún turno.</td></tr>`;
    return;
  }

  miTablaReservas.innerHTML = reservas
    .map(
      (b) => `
    <tr>
      <td><strong>${b.estilistaNombre}</strong></td>
      <td>${b.fecha}</td>
      <td><strong>${b.horaInicio} hs</strong></td>
      <td>${b.duracionMinutos} min</td>
      <td>${b.servicios.map((s) => s.nombre).join(', ')}</td>
      <td>$${b.totalPrecio.toLocaleString()}</td>
      <td><span class="etiqueta status-${b.estado}">${b.estado.toUpperCase()}</span></td>
    </tr>
  `
    )
    .join('');
};

// Enviar Reserva
document.getElementById('btnEnviarReserva').onclick = async () => {
  const usuario = obtenerSesion();
  if (!usuario) {
    //mostrarToast("Debes iniciar sesión o registrarte para solicitar un turno.", "advertencia");
    //alert('Debes iniciar sesión o registrarte para solicitar un turno.');
    setModoAutenticacion('login');
    dialogoAutenticacion.showModal();
    return;
  }
  if (serviciosSolicitados.length === 0) {
    mostrarToast("Agrega al menos un servicio a tu lista.", "advertencia");
    //alert('Agrega al menos un servicio a tu lista.');
    return;
  }
  if (!franjaHorariaSeleccionadaId) {
    mostrarToast("Selecciona un botón de horario disponible.", "advertencia");
    //alert('Selecciona un botón de horario disponible.');
    return;
  }

  try {
    await apiFetch('/api/reservas', {
      method: 'POST',
      body: JSON.stringify({ horaInicioId: franjaHorariaSeleccionadaId, servicios: serviciosSolicitados }),
    });
    mostrarToast("¡Reserva enviada! Podrás ver el estado en la sección Mis Turnos.", "exito");
    //alert('¡Reserva enviada! Podrás ver el estado en la sección Mis Turnos.');
    serviciosSolicitados = [];
    franjaHorariaSeleccionadaId = null;
    guardarYRenderizarPedido();
    await cargarEstilistasYHorarios();
    await cargarMisReservas();
  } catch (error) {
    mostrarToast(error.message, "error");
    //alert(error.message);
  }
};

// Gestión completa de modos de Autenticación
const setModoAutenticacion = (modo, preCargaEmail = '', preCargaCodigo = '') => {
  modoAutenticacion = modo;
  const tituloEl = document.getElementById('tituloAutenticacion');
  const subEl = document.getElementById('subtituloAutenticacion');
  const nombreGrupo = document.getElementById('nameGrupo');
  const telefonoGrupo = document.getElementById('phoneGrupo');
  const emailGrupo = document.getElementById('emailGrupo');
  const codigoGrupo = document.getElementById('codigoGrupo');
  const passGrupo = document.getElementById('passwordGrupo');
  const passLabel = document.getElementById('passwordLabel');
  const submitBtn = document.getElementById('autenticacionSubmitBtn');
  const linksContenedor = document.getElementById('authLinksContainer');

  if (preCargaEmail) document.getElementById('autenticacionEmail').value = preCargaEmail;
  if (preCargaCodigo) document.getElementById('autenticacionCodigo').value = preCargaCodigo;

  // restablecer visibilidad
  subEl.style.display = 'none';
  nombreGrupo.style.display = 'none';
  telefonoGrupo.style.display = 'none';
  emailGrupo.style.display = 'block';
  codigoGrupo.style.display = 'none';
  passGrupo.style.display = 'none';

  if (modo === 'login') {
    tituloEl.textContent = 'Iniciar Sesión';
    passGrupo.style.display = 'block';
    passLabel.textContent = 'Contraseña';
    submitBtn.textContent = 'Entrar';
    linksContenedor.innerHTML = `
      <a href="#" data-modo="olvideContrasena">¿Olvidaste tu contraseña?</a>
      <span>¿No tienes cuenta? <a href="#" data-modo="registrar">Regístrate aquí</a></span>
      <span>¿Tienes un código pendiente? <a href="#" data-modo="verificar">Verificar correo</a></span>
    `;
  } else if (modo === 'registrar') {
    tituloEl.textContent = 'Crear Cuenta';
    subEl.style.display = 'block';
    subEl.textContent = 'El primer usuario registrado será Administrador; el resto serán Clientes. Te enviaremos un código por email.';
    nombreGrupo.style.display = 'block';
    telefonoGrupo.style.display = 'block';
    passGrupo.style.display = 'block';
    passLabel.textContent = 'Contraseña';
    submitBtn.textContent = 'Registrarme y Enviar Código';
    linksContenedor.innerHTML = `
      <span>¿Ya tienes cuenta? <a href="#" data-modo="login">Inicia sesión</a></span>
    `;
  } else if (modo === 'verificar') {
    tituloEl.textContent = 'Verificar Correo Electrónico';
    subEl.style.display = 'block';
    subEl.textContent = 'Ingresa el código de 6 dígitos que enviamos a tu email.';
    codigoGrupo.style.display = 'block';
    submitBtn.textContent = 'Verificar Cuenta';
    linksContenedor.innerHTML = `
      <a href="#" id="reenviarCodigoLink">Reenviar código al correo</a>
      <a href="#" data-modo="login">Volver a Iniciar Sesión</a>
    `;
  } else if (modo === 'olvideContrasena') {
    tituloEl.textContent = 'Recuperar Contraseña';
    subEl.style.display = 'block';
    subEl.textContent = 'Ingresa tu correo y te enviaremos un código para restablecer tu clave.';
    submitBtn.textContent = 'Enviar Código de Recuperación';
    linksContenedor.innerHTML = `
      <a href="#" data-modo="login">Volver a Iniciar Sesión</a>
    `;
  } else if (modo === 'restablecer') {
    tituloEl.textContent = 'Restablecer Contraseña';
    subEl.style.display = 'block';
    subEl.textContent = 'Ingresa el código recibido por email y tu nueva contraseña.';
    codigoGrupo.style.display = 'block';
    passGrupo.style.display = 'block';
    passLabel.textContent = 'Nueva contraseña';
    submitBtn.textContent = 'Guardar Nueva Contraseña';
    linksContenedor.innerHTML = `
      <a href="#" data-modo="login">Cancelar y volver</a>
    `;
  }

  linksContenedor.querySelectorAll('[data-modo]').forEach((a) => {
    a.onclick = (e) => {
      e.preventDefault();
      setModoAutenticacion(a.dataset.modo);
    };
  });

  const reenviarLink = document.getElementById('reenviarCodigoLink');

  if (reenviarLink) {
    reenviarLink.onclick = async (e) => {
      e.preventDefault();
      const email = document.getElementById('autenticacionEmail').value;
      if (!email) return alert('Escribe tu correo arriba primero.');
      try {
        const respuestaServidor = await apiFetch('/api/autenticacion/reenviar-verificacion', {
          method: 'POST',
          body: JSON.stringify({ email }),
        });
        alert(respuestaServidor.mensaje);
      } catch (error) {
        alert(error.message);
      }
    };
  }
};

document.getElementById('cerrarDialogoAutenticacion').onclick = () => dialogoAutenticacion.close();

formularioAutenticacion.onsubmit = async (e) => {
  e.preventDefault();
  const nombre = document.getElementById('autenticacionNombre').value;
  const telefono = document.getElementById('autenticacionTelefono').value;
  const email = document.getElementById('autenticacionEmail').value;
  const codigo = document.getElementById('autenticacionCodigo').value;
  const contrasena = document.getElementById('autenticacionPassword').value;

  try {
    if (modoAutenticacion === 'registrar') {
      const respuestaServidor = await apiFetch('/api/autenticacion/registrar', {
        method: 'POST',
        body: JSON.stringify({ nombre, email, telefono, contrasena }),
      });
      alert(respuestaServidor.mensaje);
      setModoAutenticacion('verificar', email);
    } else if (modoAutenticacion === 'verificar') {
      const respuestaServidor = await apiFetch('/api/autenticacion/verificar-email', {
        method: 'POST',
        body: JSON.stringify({ email, codigo }),
      });
      alert(respuestaServidor.mensaje);
      if (respuestaServidor.usuario) {
        configurarSesion(respuestaServidor.usuario);
        dialogoAutenticacion.close();
        if (respuestaServidor.usuario.rol === 'titular') {
          window.location.href = '/admin.html';
        } else {
          renderizarNavegacion();
        }
      } else {
        setModoAutenticacion('login', email);
      }
    } else if (modoAutenticacion === 'login') {
      const { usuario } = await apiFetch('/api/autenticacion/login', {
        method: 'POST',
        body: JSON.stringify({ email, contrasena }),
      });
     
      configurarSesion(usuario);
      dialogoAutenticacion.close();

      if (usuario.rol === 'titular') {
        window.location.href = '/admin.html';
      } else {
        renderizarNavegacion();
      }
    } else if (modoAutenticacion === 'olvideContrasena') {
      const respuestaServidor = await apiFetch('/api/autenticacion/olvide-contrasena', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      alert(respuestaServidor.mensaje);
      setModoAutenticacion('restablecer', email);
    } else if (modoAutenticacion === 'restablecer') {
      const respuestaServidor = await apiFetch('/api/autenticacion/restablecer-contrasena', {
        method: 'POST',
        body: JSON.stringify({ email, codigo, nuevaContrasena: contrasena }),
      });
      alert(respuestaServidor.mensaje);
      setModoAutenticacion('login', email);
    }
  } catch (error) {
  
    alert(error.message);

    if (error.data?.requiereVerificacion) {
      setModoAutenticacion('verificar', error.data.email || email);
    }
  }
};

// Modificar contraseña estando logueado
document.getElementById('closeChangePassDialog').onclick = () => cambiarContrasenaDialogo.close();

document.getElementById('cambiarContrasenaForm').onsubmit = async (evento) => {
  evento.preventDefault();
  const actualContrasena = document.getElementById('actualContrasena').value;
  const nuevaContrasena = document.getElementById('nuevaContrasena').value;
  const confirmarNuevaContrasena = document.getElementById('confirmarNuevaContrasena').value;

  if (nuevaContrasena !== confirmarNuevaContrasena) {
    return alert('La nueva contraseña y su confirmación no coinciden.');
  }

  try {
    const respuestaServidor = await apiFetch('/api/autenticacion/cambiar-contrasena', {
      method: 'POST',
      body: JSON.stringify({ actualContrasena, nuevaContrasena }),
    });
    alert(respuestaServidor.mensaje);
    evento.target.reset();
    cambiarContrasenaDialogo.close();
  } catch (error) {
    alert(error.message);
  }
};

// Si viene desde el link de verificación del email (?verificarEmail=...&code=...)
const verificarURL = async () => {
  const params = new URLSearchParams(window.location.search);
  const verificarEmail = params.get('verificarEmail');
  const codigo = params.get('codigo');
  if (verificarEmail && codigo) {
    window.history.replaceState({}, document.title, '/');
    setModoAutenticacion('verificar', verificarEmail, codigo);
    dialogoAutenticacion.showModal();
  }
};

// Inicialización
(async () => {
  await fetchSesion();
  renderizarNavegacion();
  cargarServicios();
  guardarYRenderizarPedido();
  cargarEstilistasYHorarios();
  verificarURL();
 
})();
