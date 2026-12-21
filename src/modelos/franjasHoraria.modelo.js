import mongoose from 'mongoose';

const esquemaFranja = new mongoose.Schema(
  {
    estilistaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Estilista', required: true },
    fecha: { type: String, required: true },
    hora: { type: String, required: true },
    disponible: { type: Boolean, default: true },
    reservaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Reserva', default: null },
  },
  { timestamps: true }
);

esquemaFranja.index({ estilistaId: 1, fecha: 1, hora: 1 }, { unique: true });

const FranjaHoraria = mongoose.models.FranjaHoraria || mongoose.model('FranjaHoraria', esquemaFranja);
export default FranjaHoraria;
