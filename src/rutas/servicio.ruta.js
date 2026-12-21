import { Router } from 'express';
import {
  obtenerServicios,
  crearServicio,
  eliminarServicio,
  obtenerServicio,
  modificarServicio
} from '../controladores/servicio.controlador.js';
import { verificarAutenticacion, verificarTitular } from '../middlewares/autenticacion.middleware.js';
import { validarObjectId } from '../middlewares/validaciones.middleware.js';

const router = Router();

router.get('/', obtenerServicios);
router.post('/', verificarAutenticacion, verificarTitular, crearServicio);
router.delete('/:id', verificarAutenticacion, verificarTitular, validarObjectId('id'), eliminarServicio);
router.get('/:id', verificarAutenticacion, verificarTitular, validarObjectId('id'), obtenerServicio);
router.put('/:id', verificarAutenticacion, verificarTitular, validarObjectId('id'), modificarServicio);

export default router;
