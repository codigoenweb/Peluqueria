import mongoose from 'mongoose';

const esquemaEstilista = new mongoose.Schema(
  {
    nombre: { type: String, required: true, trim: true },
    especialidad: { type: String, default: 'Estilista General', trim: true },
    avatar: {
      type: String,
      default: 'https://res.cloudinary.com/mmbpilyu/image/upload/v1796490981/avatar-2.avif',
    },
    activa: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const Estilista = mongoose.models.Estilista || mongoose.model('Estilista', esquemaEstilista);
export default Estilista;
