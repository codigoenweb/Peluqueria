import mongoose from 'mongoose';
import { AppError } from '../utilidades/AppError.js';

/*El guion bajo en _res se usa por una convención de programación para indicar que ese parámetro no se va a utilizar dentro de la función, pero es obligatorio declararlo por su posición.*/



// Evita rutas maliciosas, path traversal o caracteres inválidos en la URL
export const validarUrlMiddleware = (peticion, _res, siguiente) => {
  let rutaSinCodigosEspeciales = peticion.path; // Plan B: si falla la decodificación, me quedo con la ruta original
  /**En JavaScript, si creás una variable con const o let adentro de las llaves { } de un try, esa variable muere cuando termina el try. */
  try {
    rutaSinCodigosEspeciales  = decodeURIComponent(peticion.path); // Plan A: intento decodificar
  } catch {
    return siguiente(
         
      new AppError('URL mal formada o codificación inválida.', {
        codigoEstado: 400,
        origen: 'middleware:validadorURL',
        codigo: 'URL_MAL_FORMADA',
      })
    );
  }

  if (
    rutaSinCodigosEspeciales.includes('..') ||
    rutaSinCodigosEspeciales.includes('\0') ||
    rutaSinCodigosEspeciales.includes('\\') ||
    rutaSinCodigosEspeciales.length > 512
  ) {
    return siguiente(
      new AppError('Ruta no permitida.', {
        codigoEstado: 400,
        origen: 'middleware:validadorURL',
        codigo: 'RUTA_INVALIDA',   //sin acentos
      })
    );
  }

  siguiente();
};

// Valida parámetros :id de MongoDB antes de llegar al controlador
export const validarObjectId = (paramName = 'id') => {
  return (req, _res, next) => {
    const value = req.params[paramName];
    if (!value || !mongoose.Types.ObjectId.isValid(value)) {
      return next(
        new AppError(`El identificador "${paramName}" no es válido.`, {
          statusCode: 400,
          origen: 'middleware:validacion',
          codigo: 'OBJETO_id_INVALIDO',
        })
      );
    }
    next();
  };
};
