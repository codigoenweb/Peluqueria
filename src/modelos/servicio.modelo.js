import mongoose from 'mongoose';

const esquemaServicio = new mongoose.Schema(
  {
    nombre: { type: String, required: true, trim: true },
    descripcion: { type: String, default: 'Servicio profesional de peluquería.' },
    precio: { type: Number, required: true, min: 0 },
    modulos: { type: Number, required: true, min: 1, max: 12 },
    imagen: {
      type: String,
      default: 'https://res.cloudinary.com/mmbpilyu/image/upload/v1796491164/general.jpg',
    },
  },
  { timestamps: true }
);

const Servicio = mongoose.models.Servicio || mongoose.model('Servicio', esquemaServicio);
export default Servicio;
