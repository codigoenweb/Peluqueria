import mongoose from 'mongoose';
import FranjaHoraria from '../modelos/franjasHoraria.modelo.js';
import Reserva from '../modelos/reserva.modelo.js';
import Estilista from '../modelos/estilista.modelo.js';
import { AppError } from '../utilidades/AppError.js';

const horaEnMinutos = (t) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

const minutosEnHora = (mins) => {
  const h = String(Math.floor(mins / 60)).padStart(2, '0');
  const m = String(mins % 60).padStart(2, '0');
  return `${h}:${m}`;
};

export const obtenerFranjasHorarias = async (peticion, respuesta, siguiente) => {
  try {
    const filtrado = {};
    if (peticion.query.estilistaId) {
      if (!mongoose.Types.ObjectId.isValid(peticion.query.estilistaId)) {
        return siguiente(
          new AppError('El parámetro estilistaId no es válido.', {
            codigoEstado: 400,
            origen: 'controlador:reserva:obtenerFranjasHorarias',
            codigo: 'INVALID_STYLIST_ID',
          })
        );
      }
      filtrado.estilistaId = peticion.query.estilistaId;
    }
    if (peticion.query.fecha) filtrado.fecha = String(peticion.query.fecha);

    const todasFranjasHorarias = await FranjaHoraria.find(filtrado)
      .populate('estilistaId', 'nombre especialidad avatar')
      .sort({ fecha: 1, hora: 1 });

    return respuesta.json(todasFranjasHorarias);
  } catch (err) {
    return siguiente(
      new AppError(`Error al obtener horarios: ${err.message}`, {
        codigoEstado: 500,
        origen: 'controlador:reserva:obtenerFranjasHorarias',
        codigo: 'GET_SLOTS_ERROR',
      })
    );
  }
};

export const generarAgenda = async (peticion, respuesta, siguiente) => {
  try {
    const { estilistaId, fecha, horaInicio, horaFin } = peticion.body;
    if (!estilistaId || !fecha || !horaInicio || !horaFin) {
      return siguiente(
        new AppError('Peluquera, fecha, hora inicio y fin son obligatorias.', {
          codigoEstado: 400,
          origen: 'controlador:reserva:generarAgenda',
          codigo: 'FALTAN_CAMPOS_AGENDA',
        })
      );
    }

    if (!mongoose.Types.ObjectId.isValid(estilistaId)) {
      return siguiente(
        new AppError('El ID de peluquera no es válido.', {
          codigoEstado: 400,
          origen: 'controlador:reserva:generarAgenda',
          codigo: 'ID_ESTILISTA_INVALIDO',
        })
      );
    }

    const estilista = await Estilista.findById(estilistaId);
    if (!estilista) {
      return siguiente(
        new AppError('Peluquera no encontrada.', {
          codigoEstado: 404,
          origen: 'controlador:reserva:generarAgenda',
          codigo: 'ESTILISTA_NO_ENCONTRADA',
        })
      );
    }

    let inicio = horaEnMinutos(horaInicio);
    const fin = horaEnMinutos(horaFin);
    if (inicio >= fin) {
      return siguiente(
        new AppError('La hora de fin debe ser posterior a la de inicio.', {
          codigoEstado: 400,
          origen: 'controlador:reserva:generarAgenda',
          codigo: 'RANGO_TIEMPO_INVALIDO',
        })
      );
    }

    let contadorFranjas = 0;
    while (inicio + 30 <= fin) {
      const horaStr = minutosEnHora(inicio);
      const exists = await FranjaHoraria.findOne({ estilistaId, fecha, hora: horaStr });
      if (!exists) {
        await FranjaHoraria.create({
          estilistaId,
          fecha,
          hora: horaStr,
          disponible: true,
          reservaId: null,
        });
        contadorFranjas++;
      }
      inicio += 30;
    }

    return respuesta.status(201).json({
      mensaje: `Se crearon ${contadorFranjas} módulos de 30 min para ${estilista.nombre} el ${fecha}.`,
    });
  } catch (error) {
    return siguiente(
      new AppError(`Error al generar los horarios: ${error.message}`, {
        codigoEstado: 500,
        origen: 'controlador:reserva:generarAgenda',
        codigo: 'GENERATE_SCHEDULE_ERROR',
      })
    );
  }
};

export const eliminarFranjaHoraria = async (peticion, respuesta, siguiente) => {
  try {
    const franjaHoraria = await FranjaHoraria.findById(peticion.params.id);
    if (!franjaHoraria) {
      return siguiente(
        new AppError('Horario no encontrado.', {
          codigoEstado: 404,
          origen: 'controlador:reserva:eliminarFranjaHoraria',
          codigo: 'SLOT_NOT_FOUND',
        })
      );
    }
    if (!franjaHoraria.disponible) {
      return siguiente(
        new AppError('No se puede borrar un módulo ocupado. Anula el turno primero.', {
          codigoEstado: 400,
          origen: 'controlador:reserva:eliminarFranjaHoraria',
          codigo: 'SLOT_BUSY',
        })
      );
    }

    await FranjaHoraria.findByIdAndDelete(peticion.params.id);
    return respuesta.json({ message: 'Horario eliminado.' });
  } catch (err) {
    return siguiente(
      new AppError(`Error al eliminar el horario: ${err.message}`, {
        codigoEstado: 500,
        origen: 'controlador:reserva:eliminarFranjaHoraria',
        codigo: 'DELETE_SLOT_ERROR',
      })
    );
  }
};

export const crearReserva = async (peticion, respuesta, siguiente) => {
  try {
    const { horaInicioId, servicios, clienteManual } = peticion.body;
    if (!horaInicioId || !servicios || servicios.length === 0) {
      return siguiente(
        new AppError('Selecciona un horario y al menos un servicio.', {
          codigoEstado: 400,
          origen: 'controlador:reserva:crearReserva',
          codigo: 'FALTAN_DATOS_EN_LA_RESERVA',
        })
      );
    }

    if (!mongoose.Types.ObjectId.isValid(horaInicioId)) {
      return siguiente(
        new AppError('El identificador del horario seleccionado no es válido.', {
          codigoEstado: 400,
          origen: 'controlador:reserva:crearReserva',
          codigo: 'ID_HORA_INICIO_INVALIDO',
        })
      );
    }

    const baseHorario = await FranjaHoraria.findById(horaInicioId).populate('estilistaId');
    if (!baseHorario) {
      return siguiente(
        new AppError('Horario inicial no encontrado.', {
          codigoEstado: 404,
          origen: 'controlador:reserva:crearReserva',
          codigo: 'FRANJA_HORARIA_NO_ENCONTRADA',
        })
      );
    }
    if (!baseHorario.disponible) {
      return siguiente(
        new AppError('Ese horario acaba de ser ocupado.', {
          codigoEstado: 400,
          origen: 'controlador:reserva:crearReserva',
          codigo: 'HORARIO_YA_OCUPADO',
        })
      );
    }

    const totalModulos = servicios.reduce((acumulado, franja) => acumulado + Number(franja.modulos), 0);
    const totalPrecio = servicios.reduce((acumulado, franja) => acumulado + Number(franja.precio), 0);

    const diaDelHorario = await FranjaHoraria.find({
      estilistaId: baseHorario.estilistaId._id,
      fecha: baseHorario.fecha,
    }).sort({ hora: 1 });

    const franjasNecesitadas = [];
    for (let i = 0; i < totalModulos; i++) {
      const minutosEsperados = horaEnMinutos(baseHorario.hora) + i * 30;
      const tiempoEsperado = minutosEnHora(minutosEsperados);
      const franjaDisponible = diaDelHorario.find((s) => s.hora === tiempoEsperado && s.disponible);

      if (!franjaDisponible) {
        return siguiente(
          new AppError(
            `${baseHorario.estilistaId.nombre} no tiene ${totalModulos} módulos consecutivos (${totalModulos * 30} min) disponibles a partir de las ${baseHorario.hora}.`,
            {
              codigoEstado: 400,
              origen: 'controlador:reserva:crearReserva',
              codigo: 'FRANJAS_INSUFICIENTES',
            }
          )
        );
      }
      franjasNecesitadas.push(franjaDisponible);
    }

    const nuevaReserva = await Reserva.create({
      usuarioId: peticion.usuario._id,
      estilistaId: baseHorario.estilistaId._id,
      estilistaNombre: baseHorario.estilistaId.nombre,
      clienteNombre: clienteManual || peticion.usuario.nombre,
      clienteEmail: peticion.usuario.email,
      fecha: baseHorario.fecha,
      horaInicio: baseHorario.hora,
      duracionMinutos: totalModulos * 30,
      modulosIds: franjasNecesitadas.map((s) => s._id),
      servicios: servicios.map((s) => ({
        id: s._id || s.id,
        nombre: s.nombre,
        descripcion: s.descripcion,
        precio: Number(s.precio),
        modulos: Number(s.modulos),
        imagen: s.imagen,
      })),
      totalPrecio,
      estado: peticion.usuario.rol === 'titular' ? 'confirmado' : 'pendiente',
    });

    await FranjaHoraria.updateMany(
      { _id: { $in: franjasNecesitadas.map((s) => s._id) } },
      { $set: { disponible: false, reservaId: nuevaReserva._id } }
    );

    return respuesta.status(201).json(nuevaReserva);
  } catch (err) {
    if (err instanceof AppError) return siguiente(err);
    return siguiente(
      new AppError(`Error al registrar la reserva: ${err.message}`, {
        codigoEstado: 500,
        origen: 'controlador:reserva:crearReserva',
        codigo: 'CREATE_BOOKING_ERROR',
      })
    );
  }
};

export const obtenerReservas = async (peticion, respuesta, siguiente) => {
  try {
    const filtrado = peticion.usuario.rol === 'titular' ? {} : { usuarioId: peticion.usuario._id };
    const reservas = await Reserva.find(filtrado).sort({ fecha: -1, horaInicio: 1 });
   
    return respuesta.json(reservas);
  } catch (error) {
    return siguiente(
      new AppError(`Error al obtener turnos: ${error.message}`, {
        codigoEstado: 500,
        origen: 'controlador:reserva:obtenerReservas',
        codigo: 'ERROR_OBTENER_RESERVAS',
      })
    );
  }
};

export const actualizarStatusReserva = async (peticion, respuesta, siguiente) => {
  try {
    const { estado } = peticion.body;
    const validStates = ['pendiente', 'confirmado', 'anulado'];
    if (!validStates.includes(estado)) {
      return siguiente(
        new AppError('Estado de turno no válido.', {
          codigoEstado: 400,
          origen: 'controlador:reserva:actualizarStatusReserva',
          codigo: 'STATUS_INVALIDO',
        })
      );
    }

    const reserva = await Reserva.findById(peticion.params.id);
    if (!reserva) {
      return siguiente(
        new AppError('Turno no encontrado.', {
          codigoEstado: 404,
          origen: 'controlador:reserva:actualizarStatusReserva',
          codigo: 'RESERVA_NO_ENCONTRADA',
        })
      );
    }

    reserva.estado = estado;
    await reserva.save();

    if (estado === 'anulado') {
      await FranjaHoraria.updateMany(
        { _id: { $in: reserva.modulosIds } },
        { $set: { disponible: true, reservaId: null } }
      );
    }

    return respuesta.json(reserva);
  } catch (err) {
    return siguiente(
      new AppError(`Error al actualizar el estado del turno: ${err.message}`, {
        codigoEstado: 500,
        origen: 'controlador:reserva:actualizarStatus',
        codigo: 'ERROR_MODIFICAR_STATUS',
      })
    );
  }
};
