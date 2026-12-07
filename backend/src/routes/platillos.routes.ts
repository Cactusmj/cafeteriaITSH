import { Router } from 'express';
import { ROL } from '../config/roles.js';
import { guardarOpciones, obtenerOpciones } from '../controllers/opciones.controller.js';
import {
  actualizarEstado,
  crear,
  editar,
  listar,
  quitarImagen,
  subirImagen,
} from '../controllers/platillos.controller.js';
import { autenticar } from '../middlewares/autenticar.js';
import { autorizarRol } from '../middlewares/autorizarRol.js';
import { subirImagenPlatillo } from '../middlewares/subirImagen.js';
import { envolverAsync } from '../utils/errores.js';

export const platillosRoutes = Router();

platillosRoutes.use(autenticar, autorizarRol(ROL.ADMINISTRADOR));

platillosRoutes.get('/', envolverAsync(listar));
platillosRoutes.post('/', envolverAsync(crear));
platillosRoutes.get('/:id/opciones', envolverAsync(obtenerOpciones));
platillosRoutes.put('/:id/opciones', envolverAsync(guardarOpciones));
platillosRoutes.post('/:id/imagen', subirImagenPlatillo, envolverAsync(subirImagen));
platillosRoutes.delete('/:id/imagen', envolverAsync(quitarImagen));
platillosRoutes.put('/:id', envolverAsync(editar));
platillosRoutes.patch('/:id/estado', envolverAsync(actualizarEstado));
