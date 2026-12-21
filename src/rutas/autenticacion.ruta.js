import { Router } from 'express';
import {
  obtenerUsuario,
  logout,
  registrar,
  verificarEmail,
  reenviarVerificacion,
  login,
  olvideContrasena,
  restablecerContrasena,
  cambiarContrasena,
} from '../controladores/autenticacion.controlador.js';
import { verificarAutenticacion } from '../middlewares/autenticacion.middleware.js';

const enrutador = Router();

enrutador.get('/usuario', obtenerUsuario);
enrutador.post('/logout', logout);
enrutador.post('/registrar', registrar);
enrutador.post('/verificar-email', verificarEmail);
enrutador.post('/reenviar-verificacion', reenviarVerificacion);
enrutador.post('/login', login);
enrutador.post('/olvide-contrasena', olvideContrasena);
enrutador.post('/restablecer-contrasena', restablecerContrasena);
enrutador.post('/cambiar-contrasena', verificarAutenticacion, cambiarContrasena);

export default enrutador;
