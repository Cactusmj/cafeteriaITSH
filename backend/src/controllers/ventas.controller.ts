import type { Request, Response } from 'express';
import {
  esquemaConsultaVentas,
  esquemaHistorialVentas,
} from '../schemas/ventas.schemas.js';
import {
  obtenerHistorialVentas,
  obtenerResumenVentas,
} from '../services/ventas.service.js';
import { validar } from '../utils/validar.js';

/** GET /api/admin/ventas/resumen — agregados del periodo. */
export async function resumen(req: Request, res: Response): Promise<void> {
  const consulta = validar(esquemaConsultaVentas, req.query);
  const datos = await obtenerResumenVentas(consulta);
  res.status(200).json(datos);
}

/** GET /api/admin/ventas — historial paginado con filtros. */
export async function historial(req: Request, res: Response): Promise<void> {
  const consulta = validar(esquemaHistorialVentas, req.query);
  const datos = await obtenerHistorialVentas(consulta);
  res.status(200).json(datos);
}
