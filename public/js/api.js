/**En desarrollo profesional se recomienda escribir todo el código en inglés (variables, funciones y archivos) y dejar en español únicamente los textos visibles para el usuario (como 'Error en la solicitud'). Si por un requisito académico o de tu equipo te piden todo en español, entonces conviene traducir todas las variables para mantener la coherencia. */
/**Esa estrategia es excelente para estudiar. Traducir tus variables al español mientras aprendés es una de las mejores formas de separar visualmente qué es sintaxis fija de JavaScript (obligatoria) y qué es lógica inventada por vos (flexible). */


let usuarioActual = null;

export const obtenerSesion = () => usuarioActual;

export const configurarSesion = (usuario) => {
  usuarioActual = usuario || null;
};

export const fetchSesion = async () => {
  try {
    const data = await apiFetch('/api/autenticacion/usuario');
    usuarioActual = data.usuario || null;
    return usuarioActual;
  } catch {
    usuarioActual = null;
    return null;
  }
};

export const eliminarSesion = async () => {
  try {
    await apiFetch('/api/autenticacion/logout', { method: 'POST' });
  } finally {
    usuarioActual = null;
  }
};

export const apiFetch = async (ruta, opciones = {}) => {

  const encabezados = {
    'Content-Type': 'application/json',
    ...opciones.headers,
  };

  /**Cuando el backend te responde, te manda un objeto con nombres de propiedades ya definidos por quien programó el servidor. No podés inventar estos nombres, tenés que leerlos tal cual vienen: */
  /** 1. Lo tuyo (en español) recibe el resultado de lo nativo (en inglés)*/

  const respuestaDelServidor = await fetch(ruta, {
    ...opciones,
    headers: encabezados, // Izquierda: obligatorio de fetch | Derecha: tu variable
    credentials: 'same-origin', // Todo obligatorio de fetch
  });

  const data = await respuestaDelServidor.json().catch(() => ({}));

  if (!respuestaDelServidor.ok) { // .ok es obligatorio de fetch

     // Acá leés el contrato del servidor (.error, .mensaje)
    const mensaje =
      typeof data.error === 'string'
        ? data.error
        : data.error?.mensaje || 'Error en la solicitud';

    // Creás un Error nativo y le pegás tus propiedades
    const err = new Error(mensaje);
    err.data = data;
    err.origen = data.error?.origen;
    err.codigo = data.error?.codigo;
    throw err;
  }

  return data;
};
