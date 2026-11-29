import { randomBytes } from 'node:crypto';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import type { PoolConnection } from 'mysql2/promise';
import { pool } from '../config/db.js';
import { conTransaccion } from '../config/transacciones.js';
import { ROL } from '../config/roles.js';
import { ErrorAplicacion, errorProhibido } from '../utils/errores.js';
import { anticipacionInsuficiente } from '../utils/fecha.js';
import { destinoPermitido } from '../config/estados.js';
import { logger } from '../utils/logger.js';
import { emitirAvisoListo } from './avisos/avisos.service.js';
import { obtenerProveedorPago, type ProveedorPago } from './pagos/proveedor-pago.js';

const ALFABETO_FOLIO = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const INTENTOS_FOLIO = 3;

export interface LineaPedidoEntrada {
  menu_dia_id: number;
  cantidad: number;
  opciones?: number[];
  nota?: string;
}

export interface OpcionLineaValidada {
  opcion_id: number;
  grupo: string;
  opcion: string;
  precio_extra: string;
}

export interface LineaValidada {
  menu_dia_id: number;
  platillo: string;
  cantidad: number;
  precio_unitario: string;
  subtotal: string;
  nota: string | null;
  opciones: OpcionLineaValidada[];
}

export interface CrearPedidoParametros {
  usuarioId: number;
  fechaRecoleccion: string;
  claveIdempotencia: string;
  items: LineaPedidoEntrada[];
}

export interface Solicitante {
  id: number;
  rol: string;
}

export interface LineaPedidoRespuesta {
  id: number;
  menu_dia_id: number;
  platillo: string;
  cantidad: number;
  precio_unitario: string;
  subtotal: string;
  nota: string | null;
  opciones: { grupo: string; opcion: string; precio_extra: string }[];
}

export interface PagoRespuesta {
  metodo: string;
  monto: string;
  referencia: string | null;
  fecha: string;
}

export interface PedidoRespuesta {
  id: number;
  numero: string;
  tipo: string;
  estado: string;
  fecha_recoleccion: string | null;
  total: string;
  creado_en: string;
  detalle: LineaPedidoRespuesta[];
  pago: PagoRespuesta | null;
}

/** ConfirmaciÃ³n devuelta tras pagar (sin el detalle del pedido). */
export interface ConfirmacionPago {
  id: number;
  numero: string;
  estado: string;
  total: string;
  fecha_recoleccion: string | null;
  pago: PagoRespuesta;
}

/** Resultado de un cambio de estado vÃ¡lido. */
export interface CambioEstadoRespuesta {
  id: number;
  numero: string;
  estado_anterior: string;
  estado: string;
}

export interface FilaPedido extends RowDataPacket {
  id: number;
  numero: string;
  tipo: string;
  usuario_id: number | null;
  estado: string;
  fecha_recoleccion: Date | null;
  total: string;
  creado_en: Date;
}

interface FilaMenuDia extends RowDataPacket {
  id: number;
  platillo_id: number;
  precio: string;
  disponible: number;
  activo: number;
  platillo: string;
}

interface FilaDetalle extends RowDataPacket {
  id: number;
  menu_dia_id: number;
  platillo: string;
  cantidad: number;
  precio_unitario: string;
  subtotal: string;
  nota: string | null;
}

interface FilaDetalleOpcion extends RowDataPacket {
  pedido_detalle_id: number;
  grupo_nombre: string;
  opcion_nombre: string;
  precio_extra: string;
}

interface FilaGrupoOpcionMenu extends RowDataPacket {
  grupo_id: number;
  platillo_id: number;
  grupo_nombre: string;
  obligatorio: number;
  permite_multiple: number;
  opcion_id: number | null;
  opcion_nombre: string | null;
  precio_extra: string | null;
  opcion_activa: number | null;
}

interface FilaOpcionSeleccionada extends RowDataPacket {
  opcion_id: number;
  opcion_nombre: string;
  precio_extra: string;
  opcion_activa: number;
  grupo_id: number;
  grupo_nombre: string;
  platillo_id: number;
  grupo_activo: number;
  permite_multiple: number;
}

interface FilaPago extends RowDataPacket {
  metodo: string;
  monto: string;
  referencia: string | null;
  fecha: Date;
}

function dosDigitos(valor: number): string {
  return String(valor).padStart(2, '0');
}

export function formatearImporte(valor: string | number): string {
  return Number(valor).toFixed(2);
}

export function formatearFechaHora(valor: Date | string): string {
  const fecha = valor instanceof Date ? valor : new Date(valor);
  return (
    `${fecha.getFullYear()}-${dosDigitos(fecha.getMonth() + 1)}-${dosDigitos(fecha.getDate())}` +
    `T${dosDigitos(fecha.getHours())}:${dosDigitos(fecha.getMinutes())}:${dosDigitos(fecha.getSeconds())}`
  );
}

function normalizarFechaHora(valor: string): string {
  return valor.length === 16 ? `${valor}:00` : valor;
}

export function generarFolio(): string {
  const bytes = randomBytes(8);
  let numero = '';
  for (const byte of bytes) {
    numero += ALFABETO_FOLIO[byte % ALFABETO_FOLIO.length];
  }
  return `PED-${numero}`;
}

export function esDuplicado(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: string }).code === 'ER_DUP_ENTRY'
  );
}

const SQL_PEDIDO = `SELECT p.id, p.numero, p.tipo, p.usuario_id, ep.nombre AS estado,
           p.fecha_recoleccion, p.total, p.creado_en
    FROM pedido p
    INNER JOIN estado_pedido ep ON ep.id = p.estado_id`;

export async function cargarPedido(id: number): Promise<FilaPedido | undefined> {
  const [filas] = await pool.execute<FilaPedido[]>(`${SQL_PEDIDO} WHERE p.id = ? LIMIT 1`, [id]);
  return filas[0];
}

export async function cargarPedidoBloqueado(
  conexion: PoolConnection,
  id: number,
): Promise<FilaPedido | undefined> {
  const [filas] = await conexion.execute<FilaPedido[]>(
    `${SQL_PEDIDO} WHERE p.id = ? LIMIT 1 FOR UPDATE`,
    [id],
  );
  return filas[0];
}

async function cargarDetalle(pedidoId: number): Promise<LineaPedidoRespuesta[]> {
  const [filas] = await pool.execute<FilaDetalle[]>(
    `SELECT pd.id, pd.menu_dia_id, pl.nombre AS platillo, pd.cantidad,
            pd.precio_unitario, pd.subtotal, pd.nota
     FROM pedido_detalle pd
     INNER JOIN menu_dia md ON md.id = pd.menu_dia_id
     INNER JOIN platillo pl ON pl.id = md.platillo_id
     WHERE pd.pedido_id = ?
     ORDER BY pd.id`,
    [pedidoId],
  );

  if (filas.length === 0) {
    return [];
  }

  const ids = filas.map((fila) => fila.id);
  const [opciones] = await pool.execute<FilaDetalleOpcion[]>(
    `SELECT pedido_detalle_id, grupo_nombre, opcion_nombre, precio_extra
     FROM pedido_detalle_opcion
     WHERE pedido_detalle_id IN (${ids.map(() => '?').join(', ')})
     ORDER BY id`,
    ids,
  );

  const opcionesPorDetalle = new Map<number, LineaPedidoRespuesta['opciones']>();
  for (const opcion of opciones) {
    const lista = opcionesPorDetalle.get(opcion.pedido_detalle_id) ?? [];
    lista.push({
      grupo: opcion.grupo_nombre,
      opcion: opcion.opcion_nombre,
      precio_extra: formatearImporte(opcion.precio_extra),
    });
    opcionesPorDetalle.set(opcion.pedido_detalle_id, lista);
  }

  return filas.map((fila) => ({
    id: fila.id,
    menu_dia_id: fila.menu_dia_id,
    platillo: fila.platillo,
    cantidad: fila.cantidad,
    precio_unitario: formatearImporte(fila.precio_unitario),
    subtotal: formatearImporte(fila.subtotal),
    nota: fila.nota,
    opciones: opcionesPorDetalle.get(fila.id) ?? [],
  }));
}

function mapearPago(fila: FilaPago): PagoRespuesta {
  return {
    metodo: fila.metodo,
    monto: formatearImporte(fila.monto),
    referencia: fila.referencia,
    fecha: formatearFechaHora(fila.fecha),
  };
}

export async function cargarPago(pedidoId: number): Promise<PagoRespuesta | null> {
  const [filas] = await pool.execute<FilaPago[]>(
    'SELECT metodo, monto, referencia, fecha FROM pago WHERE pedido_id = ? LIMIT 1',
    [pedidoId],
  );
  const fila = filas[0];
  return fila ? mapearPago(fila) : null;
}

export async function cargarPagoCon(
  conexion: PoolConnection,
  pedidoId: number,
): Promise<PagoRespuesta | null> {
  const [filas] = await conexion.execute<FilaPago[]>(
    'SELECT metodo, monto, referencia, fecha FROM pago WHERE pedido_id = ? LIMIT 1',
    [pedidoId],
  );
  const fila = filas[0];
  return fila ? mapearPago(fila) : null;
}

function mapearPedido(fila: FilaPedido, detalle: LineaPedidoRespuesta[], pago: PagoRespuesta | null): PedidoRespuesta {
  return {
    id: fila.id,
    numero: fila.numero,
    tipo: fila.tipo,
    estado: fila.estado,
    fecha_recoleccion: fila.fecha_recoleccion ? formatearFechaHora(fila.fecha_recoleccion) : null,
    total: formatearImporte(fila.total),
    creado_en: formatearFechaHora(fila.creado_en),
    detalle,
    pago,
  };
}

function confirmacionDePago(fila: FilaPedido, pago: PagoRespuesta): ConfirmacionPago {
  return {
    id: fila.id,
    numero: fila.numero,
    estado: 'Pagado',
    total: formatearImporte(fila.total),
    fecha_recoleccion: fila.fecha_recoleccion ? formatearFechaHora(fila.fecha_recoleccion) : null,
    pago,
  };
}

interface GrupoMenuValidacion {
  id: number;
  nombre: string;
  obligatorio: boolean;
  permiteMultiple: boolean;
}

function claveLinea(item: LineaPedidoEntrada): string {
  const opciones = [...(item.opciones ?? [])].sort((a, b) => a - b).join(',');
  const nota = (item.nota ?? '').trim();
  return `${item.menu_dia_id}|${opciones}|${nota}`;
}

export function validarLineasDuplicadas(items: LineaPedidoEntrada[]): void {
  const vistas = new Set<string>();
  for (const item of items) {
    const clave = claveLinea(item);
    if (vistas.has(clave)) {
      throw new ErrorAplicacion(
        409,
        'LINEA_DUPLICADA',
        'No se permiten lÃ­neas exactamente duplicadas en el pedido',
      );
    }
    vistas.add(clave);
  }
}

function agruparGruposMenu(
  filas: FilaGrupoOpcionMenu[],
): Map<number, Map<number, GrupoMenuValidacion>> {
  const porPlatillo = new Map<number, Map<number, GrupoMenuValidacion>>();

  for (const fila of filas) {
    let grupos = porPlatillo.get(fila.platillo_id);
    if (!grupos) {
      grupos = new Map();
      porPlatillo.set(fila.platillo_id, grupos);
    }

    let grupo = grupos.get(fila.grupo_id);
    if (!grupo) {
      grupo = {
        id: fila.grupo_id,
        nombre: fila.grupo_nombre,
        obligatorio: Boolean(fila.obligatorio),
        permiteMultiple: Boolean(fila.permite_multiple),
      };
      grupos.set(fila.grupo_id, grupo);
    }
  }

  return porPlatillo;
}

/** Valida lÃ­neas contra el menÃº de hoy y calcula total con precios vigentes. */
export async function validarItemsMenuDia(items: LineaPedidoEntrada[]): Promise<{
  lineas: LineaValidada[];
  total: number;
}> {
  if (items.length === 0) {
    throw new ErrorAplicacion(400, 'VALIDACION', 'El pedido debe incluir al menos un platillo');
  }

  validarLineasDuplicadas(items);

  const idsMenu = items.map((item) => item.menu_dia_id);
  const [entradas] = await pool.execute<FilaMenuDia[]>(
    `SELECT md.id, md.platillo_id, md.precio, md.disponible, p.activo, p.nombre AS platillo
     FROM menu_dia md
     INNER JOIN platillo p ON p.id = md.platillo_id
     WHERE md.fecha = CURRENT_DATE AND md.id IN (${idsMenu.map(() => '?').join(', ')})`,
    idsMenu,
  );
  const porId = new Map(entradas.map((entrada) => [entrada.id, entrada]));

  for (const item of items) {
    const entrada = porId.get(item.menu_dia_id);
    if (!entrada) {
      throw new ErrorAplicacion(
        404,
        'MENU_DIA_NO_ENCONTRADO',
        'Uno de los platillos seleccionados no estÃ¡ en el menÃº de hoy',
      );
    }
    if (!entrada.disponible || !entrada.activo) {
      throw new ErrorAplicacion(
        409,
        'PLATILLO_NO_DISPONIBLE',
        'Uno de los platillos seleccionados ya no estÃ¡ disponible',
      );
    }
  }

  const platillosMenu = [...new Set(entradas.map((entrada) => entrada.platillo_id))];
  const [filasGrupos] = await pool.execute<FilaGrupoOpcionMenu[]>(
    `SELECT g.id AS grupo_id, g.platillo_id, g.nombre AS grupo_nombre,
            g.obligatorio, g.permite_multiple,
            o.id AS opcion_id, o.nombre AS opcion_nombre, o.precio_extra,
            o.activo AS opcion_activa
     FROM platillo_opcion_grupo g
     LEFT JOIN platillo_opcion o ON o.grupo_id = g.id AND o.activo = TRUE
     WHERE g.platillo_id IN (${platillosMenu.map(() => '?').join(', ')})
       AND g.activo = TRUE
     ORDER BY g.platillo_id, g.orden, g.id, o.orden, o.id`,
    platillosMenu,
  );
  const gruposPorPlatillo = agruparGruposMenu(filasGrupos);

  const idsOpciones = [
    ...new Set(items.flatMap((item) => item.opciones ?? [])),
  ];
  let seleccionadas = new Map<number, FilaOpcionSeleccionada>();
  if (idsOpciones.length > 0) {
    const [filasOpciones] = await pool.execute<FilaOpcionSeleccionada[]>(
      `SELECT o.id AS opcion_id, o.nombre AS opcion_nombre, o.precio_extra,
              o.activo AS opcion_activa, g.id AS grupo_id, g.nombre AS grupo_nombre,
              g.platillo_id, g.activo AS grupo_activo, g.permite_multiple
       FROM platillo_opcion o
       INNER JOIN platillo_opcion_grupo g ON g.id = o.grupo_id
       WHERE o.id IN (${idsOpciones.map(() => '?').join(', ')})`,
      idsOpciones,
    );
    seleccionadas = new Map(filasOpciones.map((fila) => [fila.opcion_id, fila]));
  }

  let total = 0;
  const lineas: LineaValidada[] = [];
  for (const item of items) {
    const entrada = porId.get(item.menu_dia_id);
    if (!entrada) {
      continue;
    }

    const nota = item.nota?.trim() || null;
    if (nota && nota.length > 200) {
      throw new ErrorAplicacion(
        400,
        'NOTA_DEMASIADO_LARGA',
        'La nota no puede exceder 200 caracteres',
      );
    }

    const opcionesItem = item.opciones ?? [];
    if (new Set(opcionesItem).size !== opcionesItem.length) {
      throw new ErrorAplicacion(
        400,
        'SELECCION_UNICA',
        'No se puede repetir una opciÃ³n en la misma lÃ­nea',
      );
    }

    const opcionesValidadas: OpcionLineaValidada[] = [];
    const conteoPorGrupo = new Map<number, number>();
    for (const opcionId of opcionesItem) {
      const seleccion = seleccionadas.get(opcionId);
      if (!seleccion) {
        throw new ErrorAplicacion(
          404,
          'OPCION_NO_ENCONTRADA',
          'Una de las opciones seleccionadas no existe',
        );
      }
      if (seleccion.platillo_id !== entrada.platillo_id) {
        throw new ErrorAplicacion(
          400,
          'OPCION_NO_PERTENECE',
          'Una de las opciones no pertenece al platillo seleccionado',
        );
      }
      if (!seleccion.opcion_activa || !seleccion.grupo_activo) {
        throw new ErrorAplicacion(
          400,
          'OPCION_INACTIVA',
          'Una de las opciones seleccionadas no estÃ¡ disponible',
        );
      }

      conteoPorGrupo.set(
        seleccion.grupo_id,
        (conteoPorGrupo.get(seleccion.grupo_id) ?? 0) + 1,
      );
      opcionesValidadas.push({
        opcion_id: seleccion.opcion_id,
        grupo: seleccion.grupo_nombre,
        opcion: seleccion.opcion_nombre,
        precio_extra: formatearImporte(seleccion.precio_extra),
      });
    }

    const grupos = gruposPorPlatillo.get(entrada.platillo_id);
    if (grupos) {
      for (const grupo of grupos.values()) {
        const cantidad = conteoPorGrupo.get(grupo.id) ?? 0;
        if (!grupo.permiteMultiple && cantidad > 1) {
          throw new ErrorAplicacion(
            400,
            'SELECCION_UNICA',
            'Un grupo de selecciÃ³n Ãºnica no permite mÃ¡s de una opciÃ³n',
          );
        }
        if (grupo.obligatorio && cantidad === 0) {
          throw new ErrorAplicacion(
            400,
            'GRUPO_OBLIGATORIO',
            'Falta seleccionar una opciÃ³n obligatoria',
          );
        }
      }
    }

    const precioUnitario =
      Number(entrada.precio) +
      opcionesValidadas.reduce((suma, opcion) => suma + Number(opcion.precio_extra), 0);
    const subtotal = precioUnitario * item.cantidad;
    total += subtotal;

    lineas.push({
      menu_dia_id: item.menu_dia_id,
      platillo: entrada.platillo,
      cantidad: item.cantidad,
      precio_unitario: formatearImporte(precioUnitario),
      subtotal: formatearImporte(subtotal),
      nota,
      opciones: opcionesValidadas,
    });
  }

  return { lineas, total };
}

export async function insertarDetallePedido(
  ejecutor: Pick<PoolConnection, 'execute'>,
  pedidoId: number,
  lineas: LineaValidada[],
): Promise<LineaPedidoRespuesta[]> {
  const detalle: LineaPedidoRespuesta[] = [];

  for (const linea of lineas) {
    const [resultado] = await ejecutor.execute<ResultSetHeader>(
      `INSERT INTO pedido_detalle
        (pedido_id, menu_dia_id, cantidad, precio_unitario, subtotal, nota)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        pedidoId,
        linea.menu_dia_id,
        linea.cantidad,
        linea.precio_unitario,
        linea.subtotal,
        linea.nota,
      ],
    );

    for (const opcion of linea.opciones) {
      await ejecutor.execute<ResultSetHeader>(
        `INSERT INTO pedido_detalle_opcion
          (pedido_detalle_id, opcion_id, grupo_nombre, opcion_nombre, precio_extra)
         VALUES (?, ?, ?, ?, ?)`,
        [
          resultado.insertId,
          opcion.opcion_id,
          opcion.grupo,
          opcion.opcion,
          opcion.precio_extra,
        ],
      );
    }

    detalle.push({
      id: resultado.insertId,
      menu_dia_id: linea.menu_dia_id,
      platillo: linea.platillo,
      cantidad: linea.cantidad,
      precio_unitario: linea.precio_unitario,
      subtotal: linea.subtotal,
      nota: linea.nota,
      opciones: linea.opciones.map((opcion) => ({
        grupo: opcion.grupo,
        opcion: opcion.opcion,
        precio_extra: opcion.precio_extra,
      })),
    });
  }

  return detalle;
}

/** Consulta un pedido; lo ve el dueÃ±o, un administrador o el cajero (mostrador). */
export async function obtenerPedidoPorId(id: number, solicitante: Solicitante): Promise<PedidoRespuesta> {
  const fila = await cargarPedido(id);
  if (!fila) {
    throw new ErrorAplicacion(404, 'PEDIDO_NO_ENCONTRADO', 'Pedido no encontrado');
  }
  const esMostradorDeCaja = fila.tipo === 'mostrador' && solicitante.rol === ROL.CAJERO;
  if (fila.usuario_id !== solicitante.id && solicitante.rol !== ROL.ADMINISTRADOR && !esMostradorDeCaja) {
    throw errorProhibido('No tienes permiso para ver este pedido');
  }

  const [detalle, pago] = await Promise.all([cargarDetalle(id), cargarPago(id)]);
  return mapearPedido(fila, detalle, pago);
}

/** Busca un pedido por su clave de idempotencia (lo ve el dueÃ±o o un administrador). */
export async function buscarPedidoPorClave(
  claveIdempotencia: string,
  solicitante: Solicitante,
): Promise<PedidoRespuesta | null> {
  const [filas] = await pool.execute<RowDataPacket[]>(
    'SELECT id FROM pedido WHERE clave_idempotencia = ? LIMIT 1',
    [claveIdempotencia],
  );
  const fila = filas[0];
  if (!fila) {
    return null;
  }
  return obtenerPedidoPorId(fila.id, solicitante);
}

/** Crea un pedido anticipado en estado Pendiente con su folio y total recalculado. */
export async function crearPedido(parametros: CrearPedidoParametros): Promise<PedidoRespuesta> {
  validarLineasDuplicadas(parametros.items);

  const [previos] = await pool.execute<RowDataPacket[]>(
    'SELECT id FROM pedido WHERE clave_idempotencia = ? LIMIT 1',
    [parametros.claveIdempotencia],
  );
  if (previos[0]) {
    return obtenerPedidoPorId(previos[0].id, { id: parametros.usuarioId, rol: ROL.CLIENTE });
  }

  if (anticipacionInsuficiente(parametros.fechaRecoleccion)) {
    throw new ErrorAplicacion(
      400,
      'ANTICIPACION_INSUFICIENTE',
      'El pedido debe hacerse con al menos 10 minutos de anticipación',
    );
  }

  const [estados] = await pool.execute<RowDataPacket[]>(
    "SELECT id FROM estado_pedido WHERE nombre = 'Pendiente' LIMIT 1",
  );
  const estadoId = estados[0]?.id;
  if (!estadoId) {
    throw new Error('Falta el estado base Pendiente en la base de datos');
  }

  const { lineas, total } = await validarItemsMenuDia(parametros.items);

  const creado = await conTransaccion(async (conexion) => {
    const [existente] = await conexion.execute<RowDataPacket[]>(
      'SELECT id FROM pedido WHERE clave_idempotencia = ? LIMIT 1',
      [parametros.claveIdempotencia],
    );
    if (existente[0]) {
      return { pedidoId: existente[0].id as number, numero: '', detalle: null as LineaPedidoRespuesta[] | null };
    }

    let resultado: ResultSetHeader | null = null;
    let numero = '';
    for (let intento = 0; intento < INTENTOS_FOLIO; intento += 1) {
      numero = generarFolio();
      try {
        const [insersion] = await conexion.execute<ResultSetHeader>(
          `INSERT INTO pedido (numero, tipo, estado_id, usuario_id, fecha_recoleccion, total, creado_por, clave_idempotencia)
           VALUES (?, 'anticipado', ?, ?, ?, ?, ?, ?)`,
          [
            numero,
            estadoId,
            parametros.usuarioId,
            parametros.fechaRecoleccion,
            formatearImporte(total),
            parametros.usuarioId,
            parametros.claveIdempotencia,
          ],
        );
        resultado = insersion;
        break;
      } catch (error) {
        if (!esDuplicado(error)) {
          throw error;
        }
      }
    }

    if (!resultado) {
      const [existentes] = await conexion.execute<RowDataPacket[]>(
        'SELECT id FROM pedido WHERE clave_idempotencia = ? LIMIT 1',
        [parametros.claveIdempotencia],
      );
      if (existentes[0]) {
        return { pedidoId: existentes[0].id as number, numero: '', detalle: null as LineaPedidoRespuesta[] | null };
      }
      throw new ErrorAplicacion(500, 'ERROR_INTERNO', 'No se pudo crear el pedido, intente de nuevo');
    }

    const pedidoId = resultado.insertId;
    const detalle = await insertarDetallePedido(conexion, pedidoId, lineas);

    await conexion.execute<ResultSetHeader>(
      `INSERT INTO pedido_estado_historial (pedido_id, estado_anterior_id, estado_nuevo_id, cambiado_por)
       VALUES (?, NULL, ?, ?)`,
      [pedidoId, estadoId, parametros.usuarioId],
    );

    return { pedidoId, numero, detalle };
  });

  if (!creado.detalle) {
    return obtenerPedidoPorId(creado.pedidoId, { id: parametros.usuarioId, rol: ROL.CLIENTE });
  }

  return {
    id: creado.pedidoId,
    numero: creado.numero,
    tipo: 'anticipado',
    estado: 'Pendiente',
    fecha_recoleccion: normalizarFechaHora(parametros.fechaRecoleccion),
    total: formatearImporte(total),
    creado_en: formatearFechaHora(new Date()),
    detalle: creado.detalle,
    pago: null,
  };
}

const SQL_TRANSICION = `SELECT 1 AS valida
     FROM transicion_estado te
     INNER JOIN estado_pedido d ON d.id = te.desde_id
     INNER JOIN estado_pedido h ON h.id = te.hacia_id
     WHERE d.nombre = ? AND h.nombre = ?
     LIMIT 1`;

async function existeTransicion(desde: string, hacia: string): Promise<boolean> {
  const [filas] = await pool.execute<RowDataPacket[]>(SQL_TRANSICION, [desde, hacia]);
  return filas.length > 0;
}

async function existeTransicionCon(
  conexion: PoolConnection,
  desde: string,
  hacia: string,
): Promise<boolean> {
  const [filas] = await conexion.execute<RowDataPacket[]>(SQL_TRANSICION, [desde, hacia]);
  return filas.length > 0;
}

/**
 * Avanza un pedido al estado destino validando la matriz de roles y la tabla
 * de transiciones. Los pedidos Entregados o Cancelados son inmutables.
 */
export async function avanzarEstado(
  id: number,
  solicitante: Solicitante,
  destino: string,
): Promise<CambioEstadoRespuesta> {
  if (!destinoPermitido(solicitante.rol, destino)) {
    throw errorProhibido('Tu rol no puede llevar el pedido a ese estado');
  }

  const cambio = await conTransaccion(async (conexion) => {
    const fila = await cargarPedidoBloqueado(conexion, id);
    if (!fila) {
      throw new ErrorAplicacion(404, 'PEDIDO_NO_ENCONTRADO', 'Pedido no encontrado');
    }
    if (fila.estado === 'Entregado' || fila.estado === 'Cancelado') {
      throw new ErrorAplicacion(409, 'ESTADO_INVALIDO', 'El pedido ya estÃ¡ cerrado');
    }
    if (!(await existeTransicionCon(conexion, fila.estado, destino))) {
      throw new ErrorAplicacion(409, 'ESTADO_INVALIDO', 'TransiciÃ³n de estado no vÃ¡lida');
    }

    const [estados] = await conexion.execute<RowDataPacket[]>(
      'SELECT id, nombre FROM estado_pedido WHERE nombre IN (?, ?)',
      [fila.estado, destino],
    );
    const anterior = estados.find((estado) => estado.nombre === fila.estado);
    const nuevo = estados.find((estado) => estado.nombre === destino);
    if (!anterior || !nuevo) {
      throw new Error('Faltan estados en la base de datos');
    }

    await conexion.execute<ResultSetHeader>('UPDATE pedido SET estado_id = ? WHERE id = ?', [
      nuevo.id,
      id,
    ]);
    await conexion.execute<ResultSetHeader>(
      `INSERT INTO pedido_estado_historial (pedido_id, estado_anterior_id, estado_nuevo_id, cambiado_por)
       VALUES (?, ?, ?, ?)`,
      [id, anterior.id, nuevo.id, solicitante.id],
    );

    return {
      id: fila.id,
      numero: fila.numero,
      estado_anterior: fila.estado,
      estado: destino,
      usuarioId: fila.usuario_id,
    };
  });

  if (destino === 'Listo' && cambio.usuarioId != null) {
    try {
      await emitirAvisoListo({
        pedidoId: cambio.id,
        usuarioId: cambio.usuarioId,
        numero: cambio.numero,
      });
    } catch (error) {
      logger.error(
        `No se pudo registrar el aviso del pedido ${cambio.numero}: ${
          error instanceof Error ? error.message : 'desconocido'
        }`,
      );
    }
  }

  return {
    id: cambio.id,
    numero: cambio.numero,
    estado_anterior: cambio.estado_anterior,
    estado: cambio.estado,
  };
}

/**
 * Confirma el pago de un pedido Pendiente. El proveedor decide el resultado;
 * solo con aprobaciÃ³n pasa a Pagado. Un pedido ya Pagado responde la misma
 * confirmaciÃ³n (idempotente, sin duplicar el cobro).
 */
export async function pagarPedido(
  id: number,
  usuarioId: number,
  proveedor: ProveedorPago = obtenerProveedorPago(),
): Promise<ConfirmacionPago> {
  const fila = await cargarPedido(id);
  if (!fila) {
    throw new ErrorAplicacion(404, 'PEDIDO_NO_ENCONTRADO', 'Pedido no encontrado');
  }
  if (fila.usuario_id !== usuarioId) {
    throw errorProhibido('No tienes permiso para pagar este pedido');
  }

  if (fila.estado === 'Pagado') {
    const pago = await cargarPago(id);
    if (!pago) {
      throw new Error('El pedido estÃ¡ Pagado pero no tiene registro de pago');
    }
    return confirmacionDePago(fila, pago);
  }

  if (fila.estado !== 'Pendiente' || !(await existeTransicion('Pendiente', 'Pagado'))) {
    throw new ErrorAplicacion(
      409,
      'ESTADO_INVALIDO',
      'El pedido no estÃ¡ pendiente de pago',
    );
  }

  const [estados] = await pool.execute<RowDataPacket[]>(
    "SELECT id FROM estado_pedido WHERE nombre = 'Pagado' LIMIT 1",
  );
  const pagadoId = estados[0]?.id;
  if (!pagadoId) {
    throw new Error('Falta el estado Pagado en la base de datos');
  }

  const monto = formatearImporte(fila.total);
  const resultado = await proveedor.procesarPago({
    numero: fila.numero,
    monto,
    idempotencia: fila.numero,
  });

  if (!resultado.aprobado) {
    throw new ErrorAplicacion(
      402,
      'PAGO_RECHAZADO',
      resultado.mensaje ?? 'El pago fue rechazado, intente de nuevo',
    );
  }

  return conTransaccion(async (conexion) => {
    const bloqueada = await cargarPedidoBloqueado(conexion, id);
    if (!bloqueada) {
      throw new ErrorAplicacion(404, 'PEDIDO_NO_ENCONTRADO', 'Pedido no encontrado');
    }
    if (bloqueada.usuario_id !== usuarioId) {
      throw errorProhibido('No tienes permiso para pagar este pedido');
    }

    if (bloqueada.estado === 'Pagado') {
      const pago = await cargarPagoCon(conexion, id);
      if (!pago) {
        throw new Error('El pedido estÃ¡ Pagado pero no tiene registro de pago');
      }
      return confirmacionDePago(bloqueada, pago);
    }

    if (bloqueada.estado !== 'Pendiente') {
      throw new ErrorAplicacion(
        409,
        'ESTADO_INVALIDO',
        'El pedido no estÃ¡ pendiente de pago',
      );
    }

    await conexion.execute<ResultSetHeader>('UPDATE pedido SET estado_id = ? WHERE id = ?', [
      pagadoId,
      id,
    ]);
    await conexion.execute<ResultSetHeader>(
      `INSERT INTO pago (pedido_id, metodo, monto, referencia, registrado_por)
       VALUES (?, 'online', ?, ?, ?)`,
      [id, monto, resultado.referencia, usuarioId],
    );
    await conexion.execute<ResultSetHeader>(
      `INSERT INTO pedido_estado_historial (pedido_id, estado_anterior_id, estado_nuevo_id, cambiado_por)
       VALUES (?, (SELECT id FROM estado_pedido WHERE nombre = 'Pendiente' LIMIT 1), ?, ?)`,
      [id, pagadoId, usuarioId],
    );

    return {
      id: bloqueada.id,
      numero: bloqueada.numero,
      estado: 'Pagado',
      total: monto,
      fecha_recoleccion: bloqueada.fecha_recoleccion
        ? formatearFechaHora(bloqueada.fecha_recoleccion)
        : null,
      pago: {
        metodo: 'online',
        monto,
        referencia: resultado.referencia,
        fecha: formatearFechaHora(new Date()),
      },
    };
  });
}
