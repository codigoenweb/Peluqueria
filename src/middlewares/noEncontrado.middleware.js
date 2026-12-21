import path from 'node:path';
import { AppError } from '../utilidades/AppError.js';


const __dirname = import.meta.dirname;
const publicDir = path.resolve(__dirname, '../../public');

// Maneja cualquier URL desconocida sin que la aplicación falle ni devuelva errores crudos
export const noEncontradoMiddleware = (peticion, respuesta, siguiente) => {
  if (peticion.originalUrl.startsWith('/api')) {
    return siguiente(
      new AppError(`La ruta ${peticion.method} ${peticion.originalUrl} no existe.`, {
        codigoEstado: 404,
        origen: 'middleware:noEncontrado',
        codigo: 'RUTA_API_NO_ENCONTRADA',
      })
    );
  }

  // Si es una petición de archivo estático inexistente (.js, .css, .png, etc.)
  if (path.extname(peticion.path)) {
    return respuesta.status(404).type('text/plain').send('Recurso no encontrado');
  }



 
  
  // (Si tu web NO tiene router en el frontend y es solo una página, dejá tu res.redirect(302, '/'))
  // Para cualquier otra URL de navegación web, redirige limpiamente al inicio
  return res.redirect(302, '/');
};
