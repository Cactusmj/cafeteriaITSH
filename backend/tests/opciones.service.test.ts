import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/config/db.js', () => ({
  pool: { execute: vi.fn() },
}));

vi.mock('../src/config/transacciones.js', () => ({
  conTransaccion: vi.fn(),
}));

import { pool } from '../src/config/db.js';
import { conTransaccion } from '../src/config/transacciones.js';
import type {
  ConfiguracionOpcionesEntrada,
  GrupoOpcionesEntrada,
} from '../src/schemas/opciones.schemas.js';
import {
  obtenerOpcionesPlatillo,
  reemplazarOpcionesPlatillo,
} from '../src/services/opciones.service.js';

const ejecutar = pool.execute as unknown as import('vitest').Mock;
const transaccion = conTransaccion as unknown as import('vitest').Mock;

function grupoEntrada(
  nombre: string,
  overrides: Partial<GrupoOpcionesEntrada> = {},
): GrupoOpcionesEntrada {
  return {
    nombre,
    obligatorio: false,
    permite_multiple: false,
    orden: 0,
    activo: true,
    opciones: [{ nombre: 'Roja', orden: 0, activo: true }],
    ...overrides,
  };
}

function configuracion(grupos: GrupoOpcionesEntrada[]): ConfiguracionOpcionesEntrada {
  return { grupos };
}

function conexionMock() {
  return {
    execute: vi.fn(),
    beginTransaction: vi.fn(),
    commit: vi.fn(),
    rollback: vi.fn(),
    release: vi.fn(),
  };
}

beforeEach(() => {
  ejecutar.mockReset();
  transaccion.mockReset();
});

describe('opciones.service.obtenerOpcionesPlatillo', () => {
  it('devuelve grupos vacíos cuando el platillo no tiene configuración', async () => {
    ejecutar
      .mockResolvedValueOnce([[{ id: 10, nombre: 'Torta de pollo' }], []])
      .mockResolvedValueOnce([[], []]);

    const resultado = await obtenerOpcionesPlatillo(10);

    expect(resultado).toEqual({
      platillo: { id: 10, nombre: 'Torta de pollo' },
      grupos: [],
    });
  });

  it('lanza PLATILLO_NO_ENCONTRADO si el platillo no existe', async () => {
    ejecutar.mockResolvedValueOnce([[], []]);

    await expect(obtenerOpcionesPlatillo(99)).rejects.toMatchObject({
      codigo: 'PLATILLO_NO_ENCONTRADO',
      estadoHttp: 404,
    });
  });

  it('agrupa opciones por grupo y conserva el precio como texto', async () => {
    ejecutar
      .mockResolvedValueOnce([[{ id: 10, nombre: 'Torta de pollo' }], []])
      .mockResolvedValueOnce([
        [
          {
            grupo_id: 1,
            grupo_nombre: 'Salsa',
            obligatorio: 1,
            permite_multiple: 0,
            grupo_orden: 1,
            grupo_activo: 1,
            opcion_id: 11,
            opcion_nombre: 'Roja',
            precio_extra: '0.00',
            opcion_orden: 1,
            opcion_activo: 1,
          },
          {
            grupo_id: 1,
            grupo_nombre: 'Salsa',
            obligatorio: 1,
            permite_multiple: 0,
            grupo_orden: 1,
            grupo_activo: 1,
            opcion_id: 12,
            opcion_nombre: 'Verde',
            precio_extra: '0.00',
            opcion_orden: 2,
            opcion_activo: 1,
          },
        ],
        [],
      ]);

    const resultado = await obtenerOpcionesPlatillo(10);

    expect(resultado.grupos).toHaveLength(1);
    expect(resultado.grupos[0]).toMatchObject({
      id: 1,
      nombre: 'Salsa',
      obligatorio: true,
      permite_multiple: false,
      orden: 1,
      activo: true,
    });
    expect(resultado.grupos[0]?.opciones).toEqual([
      { id: 11, nombre: 'Roja', precio_extra: '0.00', orden: 1, activo: true },
      { id: 12, nombre: 'Verde', precio_extra: '0.00', orden: 2, activo: true },
    ]);
  });
});

describe('opciones.service.reemplazarOpcionesPlatillo', () => {
  it('lanza PLATILLO_NO_ENCONTRADO si el platillo no existe', async () => {
    const conexion = conexionMock();
    conexion.execute.mockResolvedValueOnce([[], []]);
    transaccion.mockImplementation(async (operacion: (conexion: unknown) => Promise<unknown>) =>
      operacion(conexion),
    );

    await expect(reemplazarOpcionesPlatillo(99, configuracion([]))).rejects.toMatchObject({
      codigo: 'PLATILLO_NO_ENCONTRADO',
      estadoHttp: 404,
    });
  });

  it('rechaza nombres de grupo duplicados sin abrir transacción', async () => {
    await expect(
      reemplazarOpcionesPlatillo(
        10,
        configuracion([grupoEntrada('Salsa'), grupoEntrada('salsa')]),
      ),
    ).rejects.toMatchObject({ codigo: 'VALIDACION', estadoHttp: 400 });

    expect(transaccion).not.toHaveBeenCalled();
  });

  it('rechaza un grupo activo sin opciones activas sin abrir transacción', async () => {
    await expect(
      reemplazarOpcionesPlatillo(
        10,
        configuracion([
          grupoEntrada('Salsa', {
            opciones: [{ nombre: 'Roja', orden: 0, activo: false }],
          }),
        ]),
      ),
    ).rejects.toMatchObject({ codigo: 'CONFIGURACION_INVALIDA', estadoHttp: 400 });

    expect(transaccion).not.toHaveBeenCalled();
  });

  it('reemplaza la configuración completa con precio extra cero', async () => {
    const conexion = conexionMock();
    conexion.execute
      .mockResolvedValueOnce([[{ id: 10 }], []])
      .mockResolvedValueOnce([{ affectedRows: 1 }, []])
      .mockResolvedValueOnce([{ insertId: 1 }, []])
      .mockResolvedValueOnce([{ insertId: 11 }, []]);
    transaccion.mockImplementation(async (operacion: (conexion: unknown) => Promise<unknown>) =>
      operacion(conexion),
    );
    ejecutar
      .mockResolvedValueOnce([[{ id: 10, nombre: 'Torta de pollo' }], []])
      .mockResolvedValueOnce([[], []]);

    const resultado = await reemplazarOpcionesPlatillo(
      10,
      configuracion([grupoEntrada('Salsa')]),
    );

    expect(resultado.grupos).toEqual([]);
    expect(conexion.execute).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining('SELECT id FROM platillo'),
      [10],
    );
    expect(conexion.execute).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining('DELETE FROM platillo_opcion_grupo'),
      [10],
    );
    expect(conexion.execute).toHaveBeenNthCalledWith(
      3,
      expect.stringContaining('INSERT INTO platillo_opcion_grupo'),
      [10, 'Salsa', false, false, 0, true],
    );
    expect(conexion.execute).toHaveBeenNthCalledWith(
      4,
      expect.stringContaining('INSERT INTO platillo_opcion'),
      [1, 'Roja', 0, true],
    );
  });

  it('propaga el error de inserción para que la transacción haga rollback', async () => {
    const conexion = conexionMock();
    const error = new Error('falló la inserción');
    conexion.execute
      .mockResolvedValueOnce([[{ id: 10 }], []])
      .mockResolvedValueOnce([{ affectedRows: 1 }, []])
      .mockRejectedValueOnce(error);
    transaccion.mockImplementation(async (operacion: (conexion: unknown) => Promise<unknown>) =>
      operacion(conexion),
    );

    await expect(
      reemplazarOpcionesPlatillo(10, configuracion([grupoEntrada('Salsa')])),
    ).rejects.toBe(error);

    expect(ejecutar).not.toHaveBeenCalled();
  });
});
