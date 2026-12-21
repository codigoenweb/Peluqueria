import mongoose from 'mongoose';

const esquemaReserva = new mongoose.Schema(
  {
    usuarioId: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', required: true },
    estilistaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Estilista', required: true },
    estilistaNombre: { type: String, required: true },
    clienteNombre: { type: String, required: true },
    clienteEmail: { type: String, required: true },
    fecha: { type: String, required: true },
    horaInicio: { type: String, required: true },
    duracionMinutos: { type: Number, required: true },
    modulosIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'FranjaHoraria' }],
    servicios: [
      {
        id: String,
        nombre: String,
        descripcion: String,
        precio: Number,
        modulos: Number,
        imagen: String,
      },
    ],
    totalPrecio: { type: Number, required: true },
    estado: { type: String, enum: ['pendiente', 'confirmado', 'anulado'], default: 'pendiente' },
  },
  { timestamps: true }
);

const Reserva = mongoose.models.Reserva || mongoose.model('Reserva', esquemaReserva);
export default Reserva;
