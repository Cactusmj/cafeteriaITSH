import { Router } from 'express';
import { ROL } from '../config/roles.js';
import { historial, resumen } from '../controllers/ventas.controller.js';
import { autenticar } from '../middlewares/autenticar.js';
import { autorizarRol } from '../middlewares/autorizarRol.js';
import { envolverAsync } from '../utils/errores.js';

/** Ventas: resumen e historial, solo para administración. */
export const adminVentasRoutes = Router();

adminVentasRoutes.use(autenticar, autorizarRol(ROL.ADMINISTRADOR));

adminVentasRoutes.get('/resumen', envolverAsync(resumen));
adminVentasRoutes.get('/', envolverAsync(historial));
