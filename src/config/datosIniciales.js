import Servicio from '../modelos/servicio.modelo.js';
import Estilista from '../modelos/estilista.modelo.js';
import FranjaHoraria from '../modelos/franjasHoraria.modelo.js';
import { AppError } from '../utilidades/AppError.js';

let datosInicialesYaGenerados = false;

export const datosIniciales = async () => {
  if (datosInicialesYaGenerados) return;

  try {
    const cantidadServicios = await Servicio.countDocuments();
    if (cantidadServicios === 0) {
      await Servicio.insertMany([
        {
          nombre: 'Corte Estilizado',
          descripcion: 'Asesoramiento de imagen, corte personalizado y terminación.',
          precio: 15000,
          modulos: 1,
          imagen: 'https://res.cloudinary.com/mmbpilyu/image/upload/v1796490193/corte.avif',
        },
        {
          nombre: 'Lavado & Brushing',
          descripcion: 'Lavado nutritivo con masaje capilar y moldeado con secador.',
          precio: 12000,
          modulos: 1,
          imagen: 'https://res.cloudinary.com/mmbpilyu/image/upload/v1796490535/lavado.avif',
          
        },
        {
          nombre: 'Coloración / Tintura Completa',
          descripcion: 'Cobertura total o cambio de tono con productos sin amoníaco.',
          precio: 42000,
          modulos: 3,
          imagen: 'https://res.cloudinary.com/mmbpilyu/image/upload/v1796490684/coloristaAvif.avif',
        },
        {
          nombre: 'Peinado Especial / Eventos',
          descripcion: 'Recogidos, ondas al agua y estilismo de larga duración.',
          precio: 28000,
          modulos: 2,
          imagen: 'https://res.cloudinary.com/mmbpilyu/image/upload/v1796490769/peinadora.avif',
        },
      ]);
      console.log('🌱 Servicios iniciales cargados en MongoDB.');
    }

    const cantidadEstilistas = await Estilista.countDocuments();
    if (cantidadEstilistas === 0) {
      const estilistasCreadas = await Estilista.insertMany([
        {
          nombre: 'Sofía Martínez',
          especialidad: 'Colorimetría & Balayage',
          avatar: 'https://res.cloudinary.com/mmbpilyu/image/upload/v1796490980/avatar-1.avif',
        },
        {
          nombre: 'Valentina Gómez',
          especialidad: 'Cortes & Estilismo',
          avatar: 'https://res.cloudinary.com/mmbpilyu/image/upload/v1796490981/avatar-2.avif',
          
        },
        {
          nombre: 'Camila Rossi',
          especialidad: 'Peinados & Eventos',
          avatar: 'https://res.cloudinary.com/mmbpilyu/image/upload/v1796490981/avatar-3.avif',
        },
      ]);

      const stringFechaLocal = (diferenciaDias) => {
        const fecha = new Date();
        fecha.setDate(fecha.getDate() + diferenciaDias);
        const anio = fecha.getFullYear();
        const mes = String(fecha.getMonth() + 1).padStart(2, '0');
        const dia = String(fecha.getDate()).padStart(2, '0');
        return `${anio}-${mes}-${dia}`;
      };

      const horasEjemplo = [
        '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
        '15:00', '15:30', '16:00', '16:30', '17:00', '17:30',
      ];
      const franjasIniciales = [];

      for (const estilista of estilistasCreadas) {
        for (let desfase = 0; desfase <= 2; desfase++) {
          const fecha = stringFechaLocal(desfase);
          for (const hora of horasEjemplo) {
            franjasIniciales.push({
              estilistaId: estilista._id,
              fecha,
              hora,
              disponible: true,
              reservaId: null,
            });
          }
        }
      }
      await FranjaHoraria.insertMany(franjasIniciales);
      console.log('🌱 Peluqueras y turnos iniciales de 3 días cargados.');
    }

    datosInicialesYaGenerados = true;
  } catch (error) {
    throw new AppError(`Error al cargar los datos iniciales (seed): ${error.message}`, {
      codigoEstado: 500,
      origen: 'datosIniciales',
      codigo: 'ERROR_EJECUCUCION_DATOS_INICIALES',
    });
  }
};
