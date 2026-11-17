import { z } from 'zod';
import { ESTADOS_PEDIDO } from '../config/estados.js';
import { diasEntreISO, esFechaISO, hoyISO, sumarDiasISO } from '../utils/fecha.js';

const fecha = z.string().refine(esFechaISO, 'La fecha debe tener el formato YYYY-MM-DD');

const tipo = z
  .string()
  .refine(
    (valor) => valor === 'anticipado' || valor === 'mostrador',
    'El tipo debe ser anticipado o mostrador',
  );

const estado = z
  .string()
  .refine(
    (valor) => (ESTADOS_PEDIDO as readonly string[]).includes(valor),
    'El estado de pedido no es válido',
  );

const camposConsulta = {
  desde: fecha.optional(),
  hasta: fecha.optional(),
  tipo: tipo.optional(),
  estado: estado.optional(),
};

interface ConRango {
  desde?: string;
  hasta?: string;
}

interface Rango {
  desde: string;
  hasta: string;
}

/** Completa el rango: últimos 7 días cuando no se envían fechas. */
function normalizarRango<T extends ConRango>(datos: T): T & Rango {
  const hasta = datos.hasta ?? hoyISO();
  const desde = datos.desde ?? sumarDiasISO(hasta, -6);
  return { ...datos, desde, hasta };
}

function validarRango(datos: Rango, contexto: z.RefinementCtx): void {
  if (datos.desde > datos.hasta) {
    contexto.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'La fecha inicial no puede ser posterior a la fecha final',
    });
    return;
  }
  if (diasEntreISO(datos.desde, datos.hasta) + 1 > 366) {
    contexto.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'El rango de fechas no puede superar 366 días',
    });
  }
}

/** Consulta del resumen de ventas (sin paginación). */
export const esquemaConsultaVentas = z
  .object(camposConsulta)
  .transform(normalizarRango)
  .superRefine(validarRango);

/** Consulta del historial de ventas (con paginación). */
export const esquemaHistorialVentas = z
  .object({
    ...camposConsulta,
    pagina: z.coerce.number().int().min(1, 'La página debe ser al menos 1').default(1),
    tamano: z.coerce
      .number()
      .int()
      .min(1, 'El tamaño de página debe ser al menos 1')
      .max(100, 'El tamaño de página no puede superar 100')
      .default(20),
  })
  .transform(normalizarRango)
  .superRefine(validarRango);

export type ConsultaVentas = z.infer<typeof esquemaConsultaVentas>;
export type ConsultaHistorialVentas = z.infer<typeof esquemaHistorialVentas>;
