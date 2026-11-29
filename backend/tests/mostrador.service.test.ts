import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/config/db.js', () => ({
  pool: { execute: vi.fn(), getConnection: vi.fn() },
}));

import { pool } from '../src/config/db.js';
import { cobrarMostrador, crearMostrador } from '../src/services/mostrador.service.js';
import { obtenerPedidoPorId } from '../src/services/pedidos.service.js';

const ejecutar = pool.execute as unknown as import('vitest').Mock;
const obtenerConexion = pool.getConnection as unknown as import('vitest').Mock;

const conexion = {
  execute: ejecutar,
  beginTransaction: vi.fn(),
  commit: vi.fn(),
  rollback: vi.fn(),
  release: vi.fn(),
};

const filasMenu = [
  { id: 12, platillo_id: 1, precio: '35.00', disponible: 1, activo: 1, platillo: 'Gordita de chicharrÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â³n' },
  { id: 16, platillo_id: 2, precio: '20.00', disponible: 1, activo: 1, platillo: 'CafÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â© de olla' },
];

const crearBase = {
  cajeroId: 2,
  clienteNombre: 'Marta',
  claveIdempotencia: '9f8e7d6c-1111-4222-8333-444455556666',
  items: [
    { menu_dia_id: 12, cantidad: 2 },
    { menu_dia_id: 16, cantidad: 1 },
  ],
};

const filaMostradorPendiente = {
  id: 9,
  numero: 'PED-3F8K2QZA',
  tipo: 'mostrador',
  usuario_id: null,
  estado: 'Pendiente',
  fecha_recoleccion: null,
  total: '90.00',
  creado_en: new Date(2026, 10, 11, 13, 2),
};

beforeEach(() => {
  ejecutar.mockReset();
  obtenerConexion.mockReset();
  conexion.beginTransaction.mockReset();
  conexion.commit.mockReset();
  conexion.rollback.mockReset();
  conexion.release.mockReset();
  obtenerConexion.mockResolvedValue(conexion);
});

describe('mostrador.service.crearMostrador', () => {
  it('crea el pedido de mostrador en Pendiente sin horario', async () => {
    ejecutar
      .mockResolvedValueOnce([[], []])
      .mockResolvedValueOnce([[{ id: 1 }], []])
      .mockResolvedValueOnce([filasMenu, []])
      .mockResolvedValueOnce([[], []])
      .mockResolvedValueOnce([[], []])
      .mockResolvedValueOnce([{ insertId: 9 }, []])
      .mockResolvedValueOnce([{ insertId: 41 }, []])
      .mockResolvedValueOnce([{ insertId: 42 }, []])
      .mockResolvedValueOnce([{ insertId: 43 }, []]);

    const pedido = await crearMostrador(crearBase);

    expect(pedido).toMatchObject({
      id: 9,
      tipo: 'mostrador',
      estado: 'Pendiente',
      total: '90.00',
      pago: null,
    });
    expect(pedido.detalle).toHaveLength(2);
    expect(pedido.detalle[0]).toMatchObject({ id: 41, nota: null, opciones: [] });
    const insertPedido = String(ejecutar.mock.calls[5]?.[0] ?? '');
    expect(insertPedido).toContain("'mostrador'");
  });

  it('rechaza PLATILLO_NO_DISPONIBLE', async () => {
    ejecutar
      .mockResolvedValueOnce([[], []])
      .mockResolvedValueOnce([[{ id: 1 }], []])
      .mockResolvedValueOnce([[{ ...filasMenu[0] }, { ...filasMenu[1], disponible: 0 }], []]);

    await expect(crearMostrador(crearBase)).rejects.toMatchObject({
      codigo: 'PLATILLO_NO_DISPONIBLE',
      estadoHttp: 409,
    });
  });

  it('devuelve el pedido existente con la misma clave de idempotencia', async () => {
    ejecutar
      .mockResolvedValueOnce([[{ id: 7 }], []])
      .mockResolvedValueOnce([
        [{ ...filaMostradorPendiente, id: 7, numero: 'PED-EXISTENTE' }],
        [],
      ])
      .mockResolvedValueOnce([[], []])
      .mockResolvedValueOnce([[], []]);

    const pedido = await crearMostrador(crearBase);

    expect(pedido.id).toBe(7);
    expect(pedido.numero).toBe('PED-EXISTENTE');
    expect(ejecutar).toHaveBeenCalledTimes(4);
  });
});

describe('mostrador.service.cobrarMostrador', () => {
  it('cobra en efectivo con cambio y deja el pedido Pagado', async () => {
    ejecutar
      .mockResolvedValueOnce([[filaMostradorPendiente], []])
      .mockResolvedValueOnce([[{ id: 2 }], []])
      .mockResolvedValueOnce([{ affectedRows: 1 }, []])
      .mockResolvedValueOnce([{ insertId: 1 }, []])
      .mockResolvedValueOnce([{ insertId: 2 }, []]);

    const cobro = await cobrarMostrador(9, 2, 100);

    expect(cobro).toMatchObject({
      id: 9,
      estado: 'Pagado',
      total: '90.00',
      monto_recibido: '100.00',
      cambio: '10.00',
      pago: { metodo: 'efectivo', monto: '90.00', referencia: 'efectivo-PED-3F8K2QZA' },
    });
    expect(ejecutar).toHaveBeenCalledTimes(5);
    expect(conexion.commit).toHaveBeenCalled();
  });

  it('hace rollback si falla una escritura del cobro', async () => {
    const error = new Error('fallo al insertar el cobro');
    ejecutar
      .mockResolvedValueOnce([[filaMostradorPendiente], []])
      .mockResolvedValueOnce([[{ id: 2 }], []])
      .mockResolvedValueOnce([{ affectedRows: 1 }, []])
      .mockRejectedValueOnce(error);

    await expect(cobrarMostrador(9, 2, 100)).rejects.toBe(error);
    expect(conexion.rollback).toHaveBeenCalled();
    expect(conexion.commit).not.toHaveBeenCalled();
  });

  it('rechaza COBRO_INSUFICIENTE dejando el pedido Pendiente', async () => {
    ejecutar.mockResolvedValueOnce([[filaMostradorPendiente], []]);

    await expect(cobrarMostrador(9, 2, 50)).rejects.toMatchObject({
      codigo: 'COBRO_INSUFICIENTE',
      estadoHttp: 402,
    });
    expect(ejecutar).toHaveBeenCalledTimes(1);
  });

  it('devuelve el mismo cobro si el pedido ya estÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¡ Pagado', async () => {
    ejecutar
      .mockResolvedValueOnce([[{ ...filaMostradorPendiente, estado: 'Pagado' }], []])
      .mockResolvedValueOnce([
        [
          {
            metodo: 'efectivo',
            monto: '90.00',
            referencia: 'efectivo-PED-3F8K2QZA',
            fecha: new Date(2026, 10, 11, 13, 3),
          },
        ],
        [],
      ]);

    const cobro = await cobrarMostrador(9, 2, 100);

    expect(cobro.estado).toBe('Pagado');
    expect(cobro.pago.referencia).toBe('efectivo-PED-3F8K2QZA');
    expect(ejecutar).toHaveBeenCalledTimes(2);
  });

  it('rechaza ESTADO_INVALIDO al cobrar un anticipado', async () => {
    ejecutar.mockResolvedValueOnce([
      [{ ...filaMostradorPendiente, tipo: 'anticipado', usuario_id: 7 }],
      [],
    ]);

    await expect(cobrarMostrador(9, 2, 100)).rejects.toMatchObject({
      codigo: 'ESTADO_INVALIDO',
      estadoHttp: 409,
    });
  });

  it('crea un pedido de mostrador con opciones y nota', async () => {
    ejecutar
      .mockResolvedValueOnce([[], []])
      .mockResolvedValueOnce([[{ id: 1 }], []])
.mockResolvedValueOnce([[{ id: 12, platillo_id: 1, precio: '35.00', disponible: 1, activo: 1, platillo: 'Gordita de chicharrÃ³n' }], []])
      .mockResolvedValueOnce([[{ grupo_id: 1, platillo_id: 1, grupo_nombre: 'Salsa', obligatorio: 1, permite_multiple: 0, opcion_id: 11, opcion_nombre: 'Roja', precio_extra: '0.00', opcion_activa: 1 }], []])
      .mockResolvedValueOnce([[{ opcion_id: 11, opcion_nombre: 'Roja', precio_extra: '0.00', opcion_activa: 1, grupo_id: 1, grupo_nombre: 'Salsa', platillo_id: 1, grupo_activo: 1, permite_multiple: 0 }], []])
      .mockResolvedValueOnce([[], []])
      .mockResolvedValueOnce([{ insertId: 9 }, []])
      .mockResolvedValueOnce([{ insertId: 41 }, []])
      .mockResolvedValueOnce([{ insertId: 501 }, []])
      .mockResolvedValueOnce([{ insertId: 43 }, []]);

    const pedido = await crearMostrador({
      cajeroId: 2,
      claveIdempotencia: '9f8e7d6c-1111-4222-8333-444455556666',
      items: [{ menu_dia_id: 12, cantidad: 1, opciones: [11], nota: 'Sin cebolla' }],
    });

    expect(pedido.detalle[0]).toMatchObject({
      id: 41,
      nota: 'Sin cebolla',
      opciones: [{ grupo: 'Salsa', opcion: 'Roja', precio_extra: '0.00' }],
    });
  });
});
