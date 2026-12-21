import mongoose from 'mongoose';
import { AppError } from '../utilidades/AppError.js';

let promesaDeConexion = null;

export const conectarBD = async () => {
  const enlace = process.env.MONGODB_ENLACE;
  if (!enlace) {
    throw new AppError('Falta definir MONGODB_ENLACE en las variables de entorno.', {
      codigoEstado: 500,
      origen: 'base_de_datos',
      codigo: 'NO_HAY_MONGODB_ENLACE',
    });
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!promesaDeConexion) {
    promesaDeConexion = mongoose
      .connect(enlace, {
        serverSelectionTimeoutMS: 10000,
      })
      .then((conexion) => {
        console.log('✅ Conectado exitosamente a MongoDB Atlas');
        return conexion.connection;
      })
      .catch((error) => {
        promesaDeConexion = null;
        throw new AppError(`Error conectando a MongoDB Atlas: ${error.message}`, {
          codigoEstado: 503,
          origen: 'base_de_datos',
          codigo: 'CONEXION_BD_FALLIDA',
        });
      });
  }

  return promesaDeConexion;
};
