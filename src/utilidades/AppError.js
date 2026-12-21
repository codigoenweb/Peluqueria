export class AppError extends Error {
  constructor(
    mensaje,
    {
      codigoEstado = 500,
      origen = 'server',
      codigo = 'ERROR_INTERNO',
      detalles = null,
      extra = {},
    } = {}
  ) {
    super(mensaje);
    this.name = 'AppError';
    this.codigoEstado = codigoEstado;
    this.origen = origen;
    this.codigo = codigo;
    this.detalles = detalles;
    this.extra = extra;
    this.esOperacional = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**• Una ruta no permitida suele significar que alguien intentó acceder a archivos privados del servidor (ej. /../.env) o envió una URL maliciosa. A esas peticiones se las frena en seco con un error HTTP (400 Bad Request o 403 Forbidden), no se les sirve la aplicación.
• Una ruta no encontrada (ej. /turnos/algo-que-no-existe) es una navegación normal donde una aplicación web (SPA) sí puede mostrar el index.html para que el frontend muestre una pantalla bonita de "Página no encontrada" o redirija al inicio. */