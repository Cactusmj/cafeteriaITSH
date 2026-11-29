import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import { pool } from '../config/db.js';
import { conTransaccion } from '../config/transacciones.js';
import type { ConfiguracionOpcionesEntrada } from '../schemas/opciones.schemas.js';
import { ErrorAplicacion, errorValidacion } from '../utils/errores.js';

interface FilaPlatillo extends RowDataPacket {
  id: number;
  nombre: string;
}

interface FilaGrupoOpcion extends RowDataPacket {
  grupo_id: number;
  grupo_nombre: string;
  obligatorio: number;
  permite_multiple: number;
  grupo_orden: number;
  grupo_activo: number;
  opcion_id: number | null;
  opcion_nombre: string | null;
  precio_extra: string | null;
  opcion_orden: number | null;
  opcion_activo: number | null;
}

export interface OpcionConfiguracion {
  id: number;
  nombre: string;
  precio_extra: string;
  orden: number;
  activo: boolean;
}

export interface GrupoConfiguracion {
  id: number;
  nombre: string;
  obligatorio: boolean;
  permite_multiple: boolean;
  orden: number;
  activo: boolean;
  opciones: OpcionConfiguracion[];
}

export interface ConfiguracionOpciones {
  platillo: { id: number; nombre: string };
  grupos: GrupoConfiguracion[];
}

const CONSULTA_PLATILLO = `
  SELECT id, nombre
  FROM platillo
  WHERE id = ?
  LIMIT 1
`;

const CONSULTA_GRUPOS = `
  SELECT
    g.id AS grupo_id,
    g.nombre AS grupo_nombre,
    g.obligatorio,
    g.permite_multiple,
    g.orden AS grupo_orden,
    g.activo AS grupo_activo,
    o.id AS opcion_id,
    o.nombre AS opcion_nombre,
    o.precio_extra,
    o.orden AS opcion_orden,
    o.activo AS opcion_activo
  FROM platillo_opcion_grupo g
  LEFT JOIN platillo_opcion o ON o.grupo_id = g.id
  WHERE g.platillo_id = ?
  ORDER BY g.orden, g.id, o.orden, o.id
`;

function noEncontrado(): ErrorAplicacion {
  return new ErrorAplicacion(404, 'PLATILLO_NO_ENCONTRADO', 'Platillo no encontrado');
}

function validarConfiguracion(configuracion: ConfiguracionOpcionesEntrada): void {
  if (configuracion.grupos.length > 10) {
    throw errorValidacion('Un platillo no puede tener más de 10 grupos');
  }

  const nombresGrupo = new Set<string>();
  for (const grupo of configuracion.grupos) {
    const claveGrupo = grupo.nombre.toLocaleLowerCase('es');
    if (nombresGrupo.has(claveGrupo)) {
      throw errorValidacion('Los nombres de grupo deben ser únicos por platillo');
    }
    nombresGrupo.add(claveGrupo);

    if (grupo.opciones.length > 20) {
      throw errorValidacion('Un grupo no puede tener más de 20 opciones');
    }

    const nombresOpcion = new Set<string>();
    for (const opcion of grupo.opciones) {
      const claveOpcion = opcion.nombre.toLocaleLowerCase('es');
      if (nombresOpcion.has(claveOpcion)) {
        throw errorValidacion('Los nombres de opción deben ser únicos dentro de cada grupo');
      }
      nombresOpcion.add(claveOpcion);
    }

    if (grupo.activo && !grupo.opciones.some((opcion) => opcion.activo)) {
      throw new ErrorAplicacion(
        400,
        'CONFIGURACION_INVALIDA',
        'Un grupo activo debe tener al menos una opción activa',
      );
    }
  }
}

function agrupar(filas: FilaGrupoOpcion[]): GrupoConfiguracion[] {
  const grupos = new Map<number, GrupoConfiguracion>();

  for (const fila of filas) {
    let grupo = grupos.get(fila.grupo_id);
    if (!grupo) {
      grupo = {
        id: fila.grupo_id,
        nombre: fila.grupo_nombre,
        obligatorio: Boolean(fila.obligatorio),
        permite_multiple: Boolean(fila.permite_multiple),
        orden: fila.grupo_orden,
        activo: Boolean(fila.grupo_activo),
        opciones: [],
      };
      grupos.set(fila.grupo_id, grupo);
    }

    if (fila.opcion_id !== null && fila.opcion_nombre !== null) {
      grupo.opciones.push({
        id: fila.opcion_id,
        nombre: fila.opcion_nombre,
        precio_extra: fila.precio_extra ?? '0.00',
        orden: fila.opcion_orden ?? 0,
        activo: Boolean(fila.opcion_activo),
      });
    }
  }

  return [...grupos.values()];
}

export async function obtenerOpcionesPlatillo(platilloId: number): Promise<ConfiguracionOpciones> {
  const [platillos] = await pool.execute<FilaPlatillo[]>(CONSULTA_PLATILLO, [platilloId]);
  const platillo = platillos[0];
  if (!platillo) {
    throw noEncontrado();
  }

  const [filas] = await pool.execute<FilaGrupoOpcion[]>(CONSULTA_GRUPOS, [platilloId]);

  return {
    platillo: { id: platillo.id, nombre: platillo.nombre },
    grupos: agrupar(filas),
  };
}

export async function reemplazarOpcionesPlatillo(
  platilloId: number,
  configuracion: ConfiguracionOpcionesEntrada,
): Promise<ConfiguracionOpciones> {
  validarConfiguracion(configuracion);

  await conTransaccion(async (conexion) => {
    const [platillos] = await conexion.execute<FilaPlatillo[]>('SELECT id FROM platillo WHERE id = ? LIMIT 1', [
      platilloId,
    ]);
    if (!platillos[0]) {
      throw noEncontrado();
    }

    await conexion.execute('DELETE FROM platillo_opcion_grupo WHERE platillo_id = ?', [platilloId]);

    for (const grupo of configuracion.grupos) {
      const [grupoInsertado] = await conexion.execute<ResultSetHeader>(
        `INSERT INTO platillo_opcion_grupo
          (platillo_id, nombre, obligatorio, permite_multiple, orden, activo)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [platilloId, grupo.nombre, grupo.obligatorio, grupo.permite_multiple, grupo.orden, grupo.activo],
      );

      for (const opcion of grupo.opciones) {
        await conexion.execute<ResultSetHeader>(
          `INSERT INTO platillo_opcion
            (grupo_id, nombre, precio_extra, orden, activo)
           VALUES (?, ?, 0.00, ?, ?)`,
          [grupoInsertado.insertId, opcion.nombre, opcion.orden, opcion.activo],
        );
      }
    }
  });

  return obtenerOpcionesPlatillo(platilloId);
}
