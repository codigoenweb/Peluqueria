import mongoose from 'mongoose';

const usuarioEsquema = new mongoose.Schema(
  {
    nombre: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    telefono: { type: String, default: '', trim: true },
    contrasena: { type: String, required: true },
    rol: { type: String, enum: ['titular', 'cliente'], default: 'cliente' },
    verificado: { type: Boolean, default: false },
    codigoVerificacion: { type: String, default: null },
    verificacionExpira: { type: Date, default: null },
    restablecerContrasenaToken: { type: String, default: null },
    restablecerContrasenaExpira: { type: Date, default: null },
  },
  { timestamps: true }
);

const Usuario = mongoose.models.Usuario || mongoose.model('Usuario', usuarioEsquema);
export default Usuario;
