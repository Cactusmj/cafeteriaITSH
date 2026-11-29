import type { Request, Response } from 'express';
import { esquemaConfiguracionOpciones } from '../schemas/opciones.schemas.js';
import {
  obtenerOpcionesPlatillo,
  reemplazarOpcionesPlatillo,
} from '../services/opciones.service.js';
import { errorValidacion } from '../utils/errores.js';
import { validar } from '../utils/validar.js';

function idDeRuta(req: Request): number {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    throw errorValidacion('Identificador inválido');
  }
  return id;
}

export async function obtenerOpciones(req: Request, res: Response): Promise<void> {
  const id = idDeRuta(req);
  const configuracion = await obtenerOpcionesPlatillo(id);
  res.status(200).json(configuracion);
}

export async function guardarOpciones(req: Request, res: Response): Promise<void> {
  const id = idDeRuta(req);
  const datos = validar(esquemaConfiguracionOpciones, req.body);
  const configuracion = await reemplazarOpcionesPlatillo(id, datos);
  res.status(200).json(configuracion);
}
