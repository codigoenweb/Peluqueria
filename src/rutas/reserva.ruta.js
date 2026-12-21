import { Router } from 'express';
import {
  obtenerFranjasHorarias,
  generarAgenda,
  eliminarFranjaHoraria,
  obtenerReservas,
  crearReserva,
  actualizarStatusReserva,
} from '../controladores/reserva.controlador.js';
import { verificarAutenticacion, verificarTitular } from '../middlewares/autenticacion.middleware.js';
import { validarObjectId } from '../middlewares/validaciones.middleware.js';

const router = Router();

router.get('/franjas-horarias', obtenerFranjasHorarias);
router.post('/franjas-horarias/generar', verificarAutenticacion, verificarTitular, generarAgenda);
router.delete('/franjas-horarias/:id', verificarAutenticacion, verificarTitular, validarObjectId('id'), eliminarFranjaHoraria);

router.get('/', verificarAutenticacion, obtenerReservas);
router.post('/', verificarAutenticacion, crearReserva);
router.patch('/:id/status', verificarAutenticacion, verificarTitular, validarObjectId('id'), actualizarStatusReserva);

export default router;
