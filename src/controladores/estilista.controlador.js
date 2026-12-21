

import Estilista from '../modelos/estilista.modelo.js';
import FranjaHoraria from '../modelos/franjasHoraria.modelo.js';
import { AppError } from '../utilidades/AppError.js';

export const obtenerEstilistas = async (_req, res, next) => {
  try {
    const estilistas = await Estilista.find().sort({ createdAt: 1 });
    return res.json(estilistas);
  } catch (err) {
    return next(
      new AppError(`Error al obtener las estilistas: ${err.message}`, {
        codigoEstado: 500,
        origen: 'controlador:estilista:obtenerEstilistas',
        codigo: 'ERROR_OBTENER_ESTILISTAS',
      })
    );
  }
};

export const crearEstilista = async (peticion, respuesta, siguiente) => {
  try {
    const count = await Estilista.countDocuments();
    if (count >= 5) {
      return siguiente(
        new AppError('Se alcanzó el límite máximo de 5 estilistas.', {
          codigoEstado: 400,
          origen: 'controlador:estilista:crearEstilista',
          codigo: 'MAXIMO_ESTILISTAS_ALCANZADO',
        })
      );
    }

    const { nombre, especialidad, avatar } = peticion.body;
    if (!nombre) {
      return siguiente(
        new AppError('El nombre de la estilista es obligatorio.', {
          codigoEstado: 400,
          origen: 'controlador:estilista:crearEstilistas',
          codigo: 'FALTA_NOMBRE_ESTILISTA',
        })
      );
    }

    const estilista = await Estilista.create({
      nombre,
      especialidad: especialidad || 'Estilista & Colorista',
      avatar:
        avatar ||
        'https://res.cloudinary.com/mmbpilyu/image/upload/v1796490203/brushing.avif',
    });

    return respuesta.status(201).json(estilista);
  } catch (error) {
    return siguiente(
      new AppError(`Error al crear la estilista: ${error.message}`, {
        codigoEstado: 500,
        origen: 'controlador:estilista:crearEstilistas',
        codigo: 'ERROR_CREAR_ESTILISTA',
      })
    );
  }
};

export const eliminarEstilista = async (peticion, respuesta, siguiente) => {
  try {
    const { id } = peticion.params;
    const horariosOcupados = await FranjaHoraria.countDocuments({ estilistaId: id, disponible: false });
    if (horariosOcupados > 0) {
      return siguiente(
        new AppError('No se puede eliminar una estilista con turnos ocupados activos.', {
          codigoEstado: 400,
          origen: 'controlador:estilista:eliminarEstilista',
          codigo: 'ESTILISTA_SIN_DISPONIBILIDAD',
        })
      );
    }

    await FranjaHoraria.deleteMany({ estilistaId: id });
    await Estilista.findByIdAndDelete(id);
    return respuesta.json({ mensaje: 'Estilista y sus horarios libres eliminados.' });
    
  } catch (error) {
    return siguiente(
      new AppError(`Error al eliminar la estilista: ${error.message}`, {
        codigoEstado: 500,
        origen: 'controlador:estilista:eliminarEstilista',
        codigo: 'ERROR_BORRAR_ESTILISTA',
      })
    );
  }
};

export const obtenerEstilista = async (peticion, respuesta, siguiente) => {
  try {
    
    const {id} = peticion.params;

    const datosEstilista = await Estilista.findOne({_id: id});

   
    return respuesta.json(datosEstilista);

  } catch (error) {
     return siguiente(
      new AppError(`Error al obtener la estilista: ${error.message}`, {
        codigoEstado: 500,
        origen: 'controlador:estilista:obtenerEstilista',
        codigo: 'ERROR_OBTENER_ESTILISTA',
      })
    );
  }
}


export const modificarEstilista = async (peticion, respuesta, siguiente) => {
  try {

    const {id} = peticion.params;


    const { nombre, especialidad, avatar } = peticion.body;

    if (!nombre) {
      return siguiente(
        new AppError('El nombre de la estilista es obligatorio.', {
          codigoEstado: 400,
          origen: 'controlador:estilista:modificaEstilista',
          codigo: 'FALTA_NOMBRE_ESTILISTA',
        })
      );
    }

    const estilistaModificada = await Estilista.findByIdAndUpdate({_id: id},
        {
        nombre,
        especialidad: especialidad || 'Estilista & Colorista',
        avatar:
          avatar ||
          'https://res.cloudinary.com/mmbpilyu/image/upload/v1796490203/brushing.avif',
        },
        { 
        returnDocument: 'after',                 // 3. Opciones: devolver el doc nuevo
        runValidators: true        //    y validar según el Schema
        }
    );



    return respuesta.json({mensaje:'Estilista modificada.'})
    
  } catch (error) {
    return siguiente(
      new AppError(`Error al modificar la estilista: ${error.message}`, {
        codigoEstado: 500,
        origen: 'controlador:estilista:modificarEstilista',
        codigo: 'ERROR_MODIFICAR_ESTILISTA',
      })
    );
  }
}