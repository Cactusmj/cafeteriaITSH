import type { RowDataPacket } from 'mysql2';
import { pool } from '../config/db.js';
import type {
  ConsultaHistorialVentas,
  ConsultaVentas,
} from '../schemas/ventas.schemas.js';
import {
  esquemaConsultaVentas,
  esquemaHistorialVentas,
} from '../schemas/ventas.schemas.js';
import { sumarDiasISO } from '../utils/fecha.js';
import { validar } from '../utils/validar.js';

interface FilaAgregados extends RowDataPacket {
  ingresos: string | number;
  numero_ventas: string | number;
  anticipado: string | number;
  mostrador: string | number;
  online: string | number;
  efectivo: string | number;
}

interface FilaEvolucion extends RowDataPacket {
  fecha: string | Date;
  ingresos: string | number;
}

interface FilaPlatillo extends RowDataPacket {
  platillo: string;
  cantidad: string | number;
  ingresos: string | number;
}

interface FilaHistorial extends RowDataPacket {
  id: number;
  folio: string;
  fecha: Date | string;
  tipo: string;
  estado: string;
  metodo_pago: string;
  total: string | number;
  cliente_id: number | null;
  cliente_nombre: string | null;
  cliente_correo: string | null;
}

interface FilaTotal extends RowDataPacket {
  total: string | number;
}

export interface ResumenVentas {
  ingresos: string;
  numero_ventas: number;
  ticket_promedio: string;
  desglose_tipo: { anticipado: number; mostrador: number };
  desglose_metodo_pago: { online: number; efectivo: number };
  evolucion_diaria: Array<{ fecha: string; ingresos: string }>;
  platillos_mas_vendidos: Array<{
    platillo: string;
    cantidad: number;
    ingresos: string;
  }>;
}

export interface VentaHistorial {
  id: number;
  folio: string;
  fecha: string;
  cliente: { id: number; nombre: string; correo: string } | null;
  tipo: string;
  estado: string;
  metodo_pago: string;
  total: string;
}

export interface HistorialVentas {
  ventas: VentaHistorial[];
  paginacion: {
    pagina: number;
    tamano: number;
    total: number;
    total_paginas: number;
  };
}

interface Filtros {
  desde: string;
  hasta: string;
  tipo?: string;
  estado?: string;
}

function importe(valor: string | number | null | undefined): string {
  return Number(valor ?? 0).toFixed(2);
}

function entero(valor: string | number | null | undefined): number {
  return Number(valor ?? 0);
}

function dosDigitos(valor: number): string {
  return String(valor).padStart(2, '0');
}

function fechaDia(valor: string | Date): string {
  if (valor instanceof Date) {
    return `${valor.getFullYear()}-${dosDigitos(valor.getMonth() + 1)}-${dosDigitos(valor.getDate())}`;
  }
  return valor.slice(0, 10);
}

function formatearFechaHora(valor: string | Date): string {
  const fecha = valor instanceof Date ? valor : new Date(valor);
  return (
    `${fecha.getFullYear()}-${dosDigitos(fecha.getMonth() + 1)}-${dosDigitos(fecha.getDate())}` +
    `T${dosDigitos(fecha.getHours())}:${dosDigitos(fecha.getMinutes())}:${dosDigitos(fecha.getSeconds())}`
  );
}

function listarDias(desde: string, hasta: string): string[] {
  const dias: string[] = [];
  let actual = desde;
  while (actual <= hasta) {
    dias.push(actual);
    actual = sumarDiasISO(actual, 1);
  }
  return dias;
}

function construirFiltros(consulta: Filtros): {
  condicion: string;
  parametros: Array<string | number>;
} {
  const parametros: Array<string | number> = [
    consulta.desde,
    sumarDiasISO(consulta.hasta, 1),
  ];
  let condicion = "pg.fecha >= ? AND pg.fecha < ? AND ep.nombre <> 'Cancelado'";

  if (consulta.tipo) {
    condicion += ' AND pe.tipo = ?';
    parametros.push(consulta.tipo);
  }
  if (consulta.estado) {
    condicion += ' AND ep.nombre = ?';
    parametros.push(consulta.estado);
  }

  return { condicion, parametros };
}

function mapearVenta(fila: FilaHistorial): VentaHistorial {
  return {
    id: fila.id,
    folio: fila.folio,
    fecha: formatearFechaHora(fila.fecha),
    cliente: fila.cliente_id
      ? {
          id: fila.cliente_id,
          nombre: fila.cliente_nombre ?? '',
          correo: fila.cliente_correo ?? '',
        }
      : null,
    tipo: fila.tipo,
    estado: fila.estado,
    metodo_pago: fila.metodo_pago,
    total: importe(fila.total),
  };
}

/** Agregados del periodo: ingresos, ventas, ticket, desgloses, serie y top 5. */
export async function obtenerResumenVentas(
  consulta: ConsultaVentas,
): Promise<ResumenVentas> {
  const datos = validar(esquemaConsultaVentas, consulta);
  const { condicion, parametros } = construirFiltros(datos);

  const [agregados] = await pool.execute<FilaAgregados[]>(
    `SELECT
       COALESCE(SUM(pg.monto), 0) AS ingresos,
       COUNT(DISTINCT pe.id) AS numero_ventas,
       COALESCE(SUM(CASE WHEN pe.tipo = 'anticipado' THEN 1 ELSE 0 END), 0) AS anticipado,
       COALESCE(SUM(CASE WHEN pe.tipo = 'mostrador' THEN 1 ELSE 0 END), 0) AS mostrador,
       COALESCE(SUM(CASE WHEN pg.metodo = 'online' THEN 1 ELSE 0 END), 0) AS online,
       COALESCE(SUM(CASE WHEN pg.metodo = 'efectivo' THEN 1 ELSE 0 END), 0) AS efectivo
     FROM pago pg
     INNER JOIN pedido pe ON pe.id = pg.pedido_id
     INNER JOIN estado_pedido ep ON ep.id = pe.estado_id
     WHERE ${condicion}`,
    parametros,
  );

  const fila = agregados[0];
  const ingresos = importe(fila?.ingresos);
  const numeroVentas = entero(fila?.numero_ventas);
  const ticketPromedio =
    numeroVentas === 0 ? '0.00' : (Number(ingresos) / numeroVentas).toFixed(2);

  const [diarias] = await pool.execute<FilaEvolucion[]>(
    `SELECT DATE_FORMAT(pg.fecha, '%Y-%m-%d') AS fecha,
            COALESCE(SUM(pg.monto), 0) AS ingresos
     FROM pago pg
     INNER JOIN pedido pe ON pe.id = pg.pedido_id
     INNER JOIN estado_pedido ep ON ep.id = pe.estado_id
     WHERE ${condicion}
     GROUP BY DATE_FORMAT(pg.fecha, '%Y-%m-%d')
     ORDER BY fecha`,
    parametros,
  );

  const ingresosPorDia = new Map(
    diarias.map((dia) => [fechaDia(dia.fecha), importe(dia.ingresos)]),
  );
  const evolucionDiaria = listarDias(datos.desde, datos.hasta).map((fecha) => ({
    fecha,
    ingresos: ingresosPorDia.get(fecha) ?? '0.00',
  }));

  const [platillos] = await pool.execute<FilaPlatillo[]>(
    `SELECT pl.nombre AS platillo,
            COALESCE(SUM(de.cantidad), 0) AS cantidad,
            COALESCE(SUM(de.subtotal), 0) AS ingresos
     FROM pedido_detalle de
     INNER JOIN pedido pe ON pe.id = de.pedido_id
     INNER JOIN menu_dia md ON md.id = de.menu_dia_id
     INNER JOIN platillo pl ON pl.id = md.platillo_id
     INNER JOIN pago pg ON pg.pedido_id = pe.id
     INNER JOIN estado_pedido ep ON ep.id = pe.estado_id
     WHERE ${condicion}
     GROUP BY pl.id, pl.nombre
     ORDER BY cantidad DESC, ingresos DESC
     LIMIT 5`,
    parametros,
  );

  return {
    ingresos,
    numero_ventas: numeroVentas,
    ticket_promedio: ticketPromedio,
    desglose_tipo: {
      anticipado: entero(fila?.anticipado),
      mostrador: entero(fila?.mostrador),
    },
    desglose_metodo_pago: {
      online: entero(fila?.online),
      efectivo: entero(fila?.efectivo),
    },
    evolucion_diaria: evolucionDiaria,
    platillos_mas_vendidos: platillos.map((platillo) => ({
      platillo: platillo.platillo,
      cantidad: entero(platillo.cantidad),
      ingresos: importe(platillo.ingresos),
    })),
  };
}

/** Historial paginado de ventas, de la más reciente a la más antigua. */
export async function obtenerHistorialVentas(
  consulta: ConsultaHistorialVentas,
): Promise<HistorialVentas> {
  const datos = validar(esquemaHistorialVentas, consulta);
  const { condicion, parametros } = construirFiltros(datos);

  const [totales] = await pool.execute<FilaTotal[]>(
    `SELECT COUNT(*) AS total
     FROM pago pg
     INNER JOIN pedido pe ON pe.id = pg.pedido_id
     INNER JOIN estado_pedido ep ON ep.id = pe.estado_id
     WHERE ${condicion}`,
    parametros,
  );

  const total = entero(totales[0]?.total);
  const totalPaginas = total === 0 ? 0 : Math.ceil(total / datos.tamano);
  const desplazamiento = (datos.pagina - 1) * datos.tamano;

  const [filas] = await pool.execute<FilaHistorial[]>(
    `SELECT pe.id, pe.numero AS folio, pg.fecha, pe.tipo, ep.nombre AS estado,
            pg.metodo AS metodo_pago, pe.total,
            u.id AS cliente_id, u.nombre AS cliente_nombre, u.correo AS cliente_correo
     FROM pago pg
     INNER JOIN pedido pe ON pe.id = pg.pedido_id
     INNER JOIN estado_pedido ep ON ep.id = pe.estado_id
     LEFT JOIN usuario u ON u.id = pe.usuario_id
     WHERE ${condicion}
     ORDER BY pg.fecha DESC, pe.id DESC
     LIMIT ? OFFSET ?`,
    [...parametros, datos.tamano, desplazamiento],
  );

  return {
    ventas: filas.map(mapearVenta),
    paginacion: {
      pagina: datos.pagina,
      tamano: datos.tamano,
      total,
      total_paginas: totalPaginas,
    },
  };
}
