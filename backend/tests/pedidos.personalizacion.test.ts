import { beforeEach, describe, expect, it, vi } from 'vitest';

const { ejecutar, conexion, poolMock } = vi.hoisted(() => {
  const ejecutar = vi.fn();
  const conexion = {
    execute: ejecutar,
    beginTransaction: vi.fn(),
    commit: vi.fn(),
    rollback: vi.fn(),
    release: vi.fn(),
  };
  return { ejecutar, conexion, poolMock: { execute: ejecutar, getConnection: vi.fn() } };
});

vi.mock('../src/config/db.js', () => ({ pool: poolMock }));

import { pool } from '../src/config/db.js';
import { crearPedido } from '../src/services/pedidos.service.js';

const obtenerConexion = pool.getConnection as unknown as import('vitest').Mock;

function dosDigitos(valor: number): string {
  return String(valor).padStart(2, '0');
}

function formatearLocal(fecha: Date): string {
  return (
    `${fecha.getFullYear()}-${dosDigitos(fecha.getMonth() + 1)}-${dosDigitos(fecha.getDate())}` +
    `T${dosDigitos(fecha.getHours())}:${dosDigitos(fecha.getMinutes())}`
  );
}

const enUnaHora = formatearLocal(new Date(Date.now() + 60 * 60_000));

const base = {
  usuarioId: 7,
  fechaRecoleccion: enUnaHora,
  claveIdempotencia: '3f1a2b4c-1111-4222-8333-444455556666',
};

const filaMenu = {
  id: 10,
  platillo_id: 1,
  precio: '45.00',
  disponible: 1,
  activo: 1,
  platillo: 'Torta de pollo',
};

const grupoSalsa = {
  grupo_id: 1,
  platillo_id: 1,
  grupo_nombre: 'Salsa',
  obligatorio: 1,
  permite_multiple: 0,
  opcion_id: 11,
  opcion_nombre: 'Roja',
  precio_extra: '0.00',
  opcion_activa: 1,
};

const grupoSalsaVerde = { ...grupoSalsa, opcion_id: 12, opcion_nombre: 'Verde' };

function mockCrearExitoso(params: {
  grupos: unknown[];
  seleccionadas?: unknown[];
  insertsDetalle?: number[];
}) {
  ejecutar
    .mockResolvedValueOnce([[], []]) // previos
    .mockResolvedValueOnce([[{ id: 1 }], []]) // estado
    .mockResolvedValueOnce([[filaMenu], []]) // menu
    .mockResolvedValueOnce([params.grupos, []]); // grupos
  if (params.seleccionadas) {
    ejecutar.mockResolvedValueOnce([params.seleccionadas, []]);
  }
  ejecutar
    .mockResolvedValueOnce([{ insertId: 3 }, []]) // pedido
    .mockResolvedValueOnce([{ insertId: params.insertsDetalle?.[0] ?? 21 }, []]); // detalle 1
}

beforeEach(() => {
  ejecutar.mockReset();
  obtenerConexion.mockReset();
  conexion.beginTransaction.mockReset();
  conexion.commit.mockReset();
  conexion.rollback.mockReset();
  conexion.release.mockReset();
  obtenerConexion.mockResolvedValue(conexion);
});

describe('pedidos.personalizacion', () => {
  it('acepta el mismo platillo con opciones distintas', async () => {
    ejecutar
      .mockResolvedValueOnce([[], []])
      .mockResolvedValueOnce([[{ id: 1 }], []])
      .mockResolvedValueOnce([[filaMenu], []])
      .mockResolvedValueOnce([[grupoSalsa, grupoSalsaVerde], []])
      .mockResolvedValueOnce([
        [
          {
            opcion_id: 11, opcion_nombre: 'Roja', precio_extra: '0.00', opcion_activa: 1,
            grupo_id: 1, grupo_nombre: 'Salsa', platillo_id: 1, grupo_activo: 1, permite_multiple: 0,
          },
          {
            opcion_id: 12, opcion_nombre: 'Verde', precio_extra: '0.00', opcion_activa: 1,
            grupo_id: 1, grupo_nombre: 'Salsa', platillo_id: 1, grupo_activo: 1, permite_multiple: 0,
          },
        ],
        [],
      ])
      .mockResolvedValueOnce([[], []])
      .mockResolvedValueOnce([{ insertId: 3 }, []])
      .mockResolvedValueOnce([{ insertId: 21 }, []])
      .mockResolvedValueOnce([{ insertId: 501 }, []])
      .mockResolvedValueOnce([{ insertId: 22 }, []])
      .mockResolvedValueOnce([{ insertId: 502 }, []])
      .mockResolvedValueOnce([{ insertId: 31 }, []]);

    const pedido = await crearPedido({
      ...base,
      items: [
        { menu_dia_id: 10, cantidad: 1, opciones: [11] },
        { menu_dia_id: 10, cantidad: 1, opciones: [12] },
      ],
    });

    expect(pedido.detalle).toHaveLength(2);
    expect(pedido.detalle[0]).toMatchObject({
      id: 21,
      opciones: [{ grupo: 'Salsa', opcion: 'Roja', precio_extra: '0.00' }],
    });
    expect(pedido.detalle[1]).toMatchObject({
      id: 22,
      opciones: [{ grupo: 'Salsa', opcion: 'Verde', precio_extra: '0.00' }],
    });
  });

  it('acepta el mismo platillo con nota distinta', async () => {
    ejecutar
      .mockResolvedValueOnce([[], []])
      .mockResolvedValueOnce([[{ id: 1 }], []])
      .mockResolvedValueOnce([[filaMenu], []])
      .mockResolvedValueOnce([[], []])
      .mockResolvedValueOnce([{ insertId: 3 }, []])
      .mockResolvedValueOnce([{ insertId: 21 }, []])
      .mockResolvedValueOnce([{ insertId: 22 }, []])
      .mockResolvedValueOnce([{ insertId: 31 }, []]);

    const pedido = await crearPedido({
      ...base,
      items: [
        { menu_dia_id: 10, cantidad: 1, nota: 'Sin cebolla' },
        { menu_dia_id: 10, cantidad: 1, nota: 'Con todo' },
      ],
    });

    expect(pedido.detalle[0]).toMatchObject({ nota: 'Sin cebolla' });
    expect(pedido.detalle[1]).toMatchObject({ nota: 'Con todo' });
  });

  it('rechaza lÃ­nea duplicada exacta con LINEA_DUPLICADA', async () => {
    await expect(
      crearPedido({
        ...base,
        items: [
          { menu_dia_id: 10, cantidad: 1, opciones: [12, 11], nota: 'Sin cebolla' },
          { menu_dia_id: 10, cantidad: 2, opciones: [11, 12], nota: 'Sin cebolla' },
        ],
      }),
    ).rejects.toMatchObject({ codigo: 'LINEA_DUPLICADA', estadoHttp: 409 });

    expect(ejecutar).not.toHaveBeenCalled();
  });

  it('rechaza nota de 201 caracteres', async () => {
    ejecutar
      .mockResolvedValueOnce([[], []])
      .mockResolvedValueOnce([[{ id: 1 }], []])
      .mockResolvedValueOnce([[filaMenu], []])
      .mockResolvedValueOnce([[], []]);

    await expect(
      crearPedido({
        ...base,
        items: [{ menu_dia_id: 10, cantidad: 1, nota: 'a'.repeat(201) }],
      }),
    ).rejects.toMatchObject({ codigo: 'NOTA_DEMASIADO_LARGA', estadoHttp: 400 });
  });

  it('rechaza opciÃ³n de otro platillo', async () => {
    ejecutar
      .mockResolvedValueOnce([[], []])
      .mockResolvedValueOnce([[{ id: 1 }], []])
      .mockResolvedValueOnce([[filaMenu], []])
      .mockResolvedValueOnce([[], []])
      .mockResolvedValueOnce([
        [
          {
            opcion_id: 99, opcion_nombre: 'Extra', precio_extra: '0.00', opcion_activa: 1,
            grupo_id: 5, grupo_nombre: 'Extras', platillo_id: 2, grupo_activo: 1, permite_multiple: 0,
          },
        ],
        [],
      ]);

    await expect(
      crearPedido({ ...base, items: [{ menu_dia_id: 10, cantidad: 1, opciones: [99] }] }),
    ).rejects.toMatchObject({ codigo: 'OPCION_NO_PERTENECE', estadoHttp: 400 });
  });

  it('rechaza opciÃ³n inactiva', async () => {
    ejecutar
      .mockResolvedValueOnce([[], []])
      .mockResolvedValueOnce([[{ id: 1 }], []])
      .mockResolvedValueOnce([[filaMenu], []])
      .mockResolvedValueOnce([[], []])
      .mockResolvedValueOnce([
        [
          {
            opcion_id: 11, opcion_nombre: 'Roja', precio_extra: '0.00', opcion_activa: 0,
            grupo_id: 1, grupo_nombre: 'Salsa', platillo_id: 1, grupo_activo: 1, permite_multiple: 0,
          },
        ],
        [],
      ]);

    await expect(
      crearPedido({ ...base, items: [{ menu_dia_id: 10, cantidad: 1, opciones: [11] }] }),
    ).rejects.toMatchObject({ codigo: 'OPCION_INACTIVA', estadoHttp: 400 });
  });

  it('rechaza opciÃ³n repetida en grupo Ãºnico', async () => {
    ejecutar
      .mockResolvedValueOnce([[], []])
      .mockResolvedValueOnce([[{ id: 1 }], []])
      .mockResolvedValueOnce([[filaMenu], []])
      .mockResolvedValueOnce([[grupoSalsa, grupoSalsaVerde], []])
      .mockResolvedValueOnce([
        [
          {
            opcion_id: 11, opcion_nombre: 'Roja', precio_extra: '0.00', opcion_activa: 1,
            grupo_id: 1, grupo_nombre: 'Salsa', platillo_id: 1, grupo_activo: 1, permite_multiple: 0,
          },
          {
            opcion_id: 12, opcion_nombre: 'Verde', precio_extra: '0.00', opcion_activa: 1,
            grupo_id: 1, grupo_nombre: 'Salsa', platillo_id: 1, grupo_activo: 1, permite_multiple: 0,
          },
        ],
        [],
      ]);

    await expect(
      crearPedido({ ...base, items: [{ menu_dia_id: 10, cantidad: 1, opciones: [11, 12] }] }),
    ).rejects.toMatchObject({ codigo: 'SELECCION_UNICA', estadoHttp: 400 });
  });

  it('rechaza grupo obligatorio sin selecciÃ³n', async () => {
    ejecutar
      .mockResolvedValueOnce([[], []])
      .mockResolvedValueOnce([[{ id: 1 }], []])
      .mockResolvedValueOnce([[filaMenu], []])
      .mockResolvedValueOnce([[grupoSalsa, grupoSalsaVerde], []]);

    await expect(
      crearPedido({ ...base, items: [{ menu_dia_id: 10, cantidad: 1 }] }),
    ).rejects.toMatchObject({ codigo: 'GRUPO_OBLIGATORIO', estadoHttp: 400 });
  });
});
