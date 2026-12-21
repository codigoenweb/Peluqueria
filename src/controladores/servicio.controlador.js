import Servicio from '../modelos/servicio.modelo.js';
import { AppError } from '../utilidades/AppError.js';

export const obtenerServicios = async (_peticion, respuesta, siguiente) => {
  try {
    const servicios = await Servicio.find().sort({ createdAt: 1 });
    return respuesta.json(servicios);
  } catch (error) {
    return siguiente(
      new AppError(`Error al cargar servicios: ${error.message}`, {
        codigoEstado: 500,
        origen: 'controlador:servicio:obtenerServicios',
        codigo: 'ERROR_OBTENER_SERVICIOS',
      })
    );
  }
};

export const crearServicio = async (peticion, respuesta, siguiente) => {
  try {
    const { nombre, descripcion, precio, modulos, imagen } = peticion.body;
    if (!nombre || !precio || !modulos) {
      return siguiente(
        new AppError('Nombre, precio y módulos de 30 min son requeridos.', {
          codigoEstado: 400,
          origen: 'controlador:servicio:crearServicio',
          codigo: 'FALTAN_CAMPOS_SERVICIO',
        })
      );
    }

    const nuevoServicio = await Servicio.create({
      nombre,
      descripcion: descripcion || 'Servicio profesional de peluquería.',
      precio: Number(precio),
      modulos: Number(modulos),
      imagen:
        imagen ||
        'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=600&q=80',
    });

    return respuesta.status(201).json(nuevoServicio);
  } catch (error) {
    return siguiente(
      new AppError(`Error al crear servicio: ${error.message}`, {
        codigoEstado: 500,
        origen: 'controlador:servicio:crearServicio',
        codigo: 'ERROR_CREAR_SERVICIO',
      })
    );
  }
};

export const eliminarServicio = async (peticion, respuesta, siguiente) => {
  try {
    await Servicio.findByIdAndDelete(peticion.params.id);
    return respuesta.json({ mensaje: 'Servicio eliminado.' });
  } catch (error) {
    return siguiente(
      new AppError(`Error al eliminar servicio: ${error.message}`, {
        codigoEstado: 500,
        origen: 'controller:servicio:eliminarServicio',
        codigo: 'ERROR_ELIMINAR_SERVICIO',
      })
    );
  }
};

export const obtenerServicio = async (peticion, respuesta, siguiente) =>{

   try {
      
      const {id} = peticion.params;
  
      const datosServicio = await Servicio.findOne({_id: id});
  
     
      return respuesta.json(datosServicio);
  
    } catch (error) {
       return siguiente(
        new AppError(`Error al obtener la estilista: ${error.message}`, {
          codigoEstado: 500,
          origen: 'controller:estilista:obtenerServicio',
          codigo: 'ERROR_OBTENER_SERVICIO',
        })
      );
    }
}

export const modificarServicio = async (peticion, respuesta,siguiente) => {
   
  try {

    const {id} = peticion.params;


    const { nombre, descripcion, precio, modulos, imagen  } = peticion.body;

     if (!nombre || !precio || !modulos) {
      return siguiente(
        new AppError('Nombre, precio y módulos de 30 min son requeridos.', {
          codigoEstado: 400,
          origen: 'controlador:servicio:modificarServicio',
          codigo: 'FALTAN_CAMPOS_SERVICIO',
        })
      );
    }

    const servicioModificado = await Servicio.findByIdAndUpdate({_id: id},
        {
        nombre,
        descripcion: descripcion || 'Servicio profesional de peluquería.',
        precio: Number(precio),
        modulos: Number(modulos),
        imagen:
          imagen ||
          'https://res.cloudinary.com/mmbpilyu/image/upload/v1796491164/general.jpg',
        },
        { 
        returnDocument: 'after',                 // 3. Opciones: devolver el doc nuevo
        runValidators: true        //    y validar según el Schema
        }
    );


    return respuesta.json({mensaje:'Servicio Modificado.'})
    
  } catch (error) {
    return siguiente(
      new AppError(`Error al modificar la estilista: ${error.message}`, {
        codigoEstado: 500,
        origen: 'controller:estilista:modificarEstilista',
        codigo: 'ERROR_MODIFICAR_ESTILISTA',
      })
    );
  }
}