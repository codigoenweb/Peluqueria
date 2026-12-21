export const manejoErroresMiddleware = (error, peticion, respuesta, _siguiente) => {
  let codigoEstado = error.codigoEstado || 500;
  let origen = error.origen || 'server';
  let codigo = error.codigo || 'ERROR_INTERNO_SERVER';
  let mensaje = error.message || 'Error interno del servidor.';

  // Identificación automática del origen si el error proviene de librerías externas
  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    codigoEstado = 400;
    origen = 'middleware:jsonParser';
    codigo = 'CUERPO_JSON_INVALIDO';
    mensaje = 'El cuerpo de la solicitud no contiene un JSON válido.';
  } else if (error.name === 'ValidationError' && origen === 'server') {
    codigoEstado = 400;
    origen = 'database:mongooseValidacion';
    codigo = 'MONGO_VALIDACION_ERROR';
  } else if (error.name === 'CastError' && origen === 'server') {
    codigoEstado = 400;
    origen = 'database:mongooseCast';
    codigo = 'MONGO_CAST_ERROR';
    mensaje = 'Formato de parámetro inválido en la consulta.';
  } else if (error.code === 11000) {
    codigoEstado = 409;
    origen = 'database:mongoClaveDuplicada';
    codigo = 'CLAVE_DUPLICADA_ERROR';
    mensaje = 'Ya existe un registro con ese valor único.';
  } else if (
    error.name === 'MongoNetworkError' ||
    error.name === 'MongooseServerSelectionError'
  ) {
    codigoEstado = 503;
    origen = 'database:conexion';
    codigo = 'DB_NO_DISPONIBLE';
    mensaje = 'No hay conexión disponible con la base de datos.';
  }

  // Diferenciar error esperado de cliente (4xx) vs fallo crítico del servidor (5xx)
  const esErrorCliente = codigoEstado < 500;

  if (esErrorCliente) {
    // Log limpio de 1 sola línea (sin stack trace ni ❌) para errores operacionales
    console.warn(
      `⚠️ [WARN][origen=${origen}][codigo=${codigo}][${peticion.method} ${peticion.originalUrl}]: ${mensaje}`
    );
  } else {
    // Error crítico (500+): se imprime completo incluso en el VPS para poder debuggear
    console.error(
      `❌ [ERROR][origen=${origen}][codigo=${codigo}][${peticion.method} ${peticion.originalUrl}]: ${mensaje}`
    );
    if (error.stack) {
      console.error(error.stack);
    }
  }

  
  // Ocultar detalles técnicos de JS al cliente si es un error inesperado (500) en producción
  const esErrorInesperado = !error.esOperacional && codigoEstado === 500;
  const mensajeParaCliente =
    esErrorInesperado && process.env.NODE_ENV === 'production'
      ? 'Ocurrió un error inesperado en el servidor. Por favor, intentá más tarde.'
      : mensaje;

  return respuesta.status(codigoEstado).json({
    ok: false,
    error: {
      mensaje: mensajeParaCliente,
      origen,
      codigo,
      ...(error.detalles ? { detalles: error.detalles } : {}),
    },
    ...(error.extra || {}),
  });
};
/**• En tu PC y en el VPS (errores 400–499): Contraseñas incorrectas, datos inválidos o claves duplicadas salen con ⚠️ [WARN] en una sola línea, sin stack trace.
• En el VPS (errores 500+): Si se cae Mongo o hay un bug en el código, sí imprime la ❌ y el error.stack en los logs del VPS para que sepas exactamente en qué archivo y línea falló.
• Recordatorio: Asegurate de tener NODE_ENV=production en el archivo .env de tu VPS.En Vercel no hace falta (ni debés) configurarla. */