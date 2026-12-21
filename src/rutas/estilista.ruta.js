import { Router } from 'express';
import {
  obtenerEstilistas,
  crearEstilista,
  eliminarEstilista,
  obtenerEstilista,
  modificarEstilista
} from '../controladores/estilista.controlador.js';
import { verificarAutenticacion, verificarTitular } from '../middlewares/autenticacion.middleware.js';
import { validarObjectId } from '../middlewares/validaciones.middleware.js';

const enrutador = Router();

enrutador.get('/', obtenerEstilistas);
enrutador.post('/', verificarAutenticacion, verificarTitular, crearEstilista);
enrutador.delete('/:id', verificarAutenticacion, verificarTitular, validarObjectId('id'), eliminarEstilista);
enrutador.get('/:id', verificarAutenticacion, verificarTitular, validarObjectId('id'), obtenerEstilista);
enrutador.put('/:id', verificarAutenticacion, verificarTitular, validarObjectId('id'), modificarEstilista);

export default enrutador;
