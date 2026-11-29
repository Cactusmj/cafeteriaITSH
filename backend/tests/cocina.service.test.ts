import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/config/db.js', () => ({
  pool: { execute: vi.fn() },
}));

import { pool } from '../src/config/db.js';
import { obtenerTablero } from '../src/services/cocina.service.js';

const ejecutar = pool.execute as unknown as import('vitest').Mock;

beforeEach(() => {
  ejecutar.mockReset();
});

describe('cocina.service.obtenerTablero', () => {
  it('lista ambos orígenes ordenados por llegada con detalle y espera', async () => {
    const ahora = Date.now();
    ejecutar
      .mockResolvedValueOnce([
        [
          {
            id: 9,
            numero: 'PED-MOSTRADOR',
            tipo: 'mostrador',
            estado: 'Pagado',
            cliente_nombre: 'Marta',
            duenio: null,
            total: '70.00',
            creado_en: new Date(ahora - 360_000),
          },
          {
            id: 4,
            numero: 'PED-ANTICIPADO',
            tipo: 'anticipado',
            estado: 'En preparación',
            cliente_nombre: null,
            duenio: 'Alumno Prueba',
            total: '95.00',
            creado_en: new Date(ahora - 120_000),
          },
        ],
        [],
      ])
      .mockResolvedValueOnce([
        [
          { id: 41, pedido_id: 9, platillo: 'Gordita de chicharrón', cantidad: 2, nota: 'Sin cebolla' },
          { id: 42, pedido_id: 4, platillo: 'Agua de horchata', cantidad: 1, nota: null },
        ],
        [],
      ])
      .mockResolvedValueOnce([
        [
          {
            pedido_detalle_id: 41,
            grupo_nombre: 'Salsa',
            opcion_nombre: 'Roja',
            precio_extra: '0.00',
          },
        ],
        [],
      ]);

    const tablero = await obtenerTablero();

    expect(tablero).toHaveLength(2);
    expect(tablero[0]).toMatchObject({
      numero: 'PED-MOSTRADOR',
      tipo: 'mostrador',
      estado: 'Pagado',
      cliente: 'Marta',
      minutos_en_espera: 6,
    });
    expect(tablero[0]?.detalle).toEqual([
      {
        id: 41,
        platillo: 'Gordita de chicharrón',
        cantidad: 2,
        nota: 'Sin cebolla',
        opciones: [{ grupo: 'Salsa', opcion: 'Roja', precio_extra: '0.00' }],
      },
    ]);
    expect(tablero[1]).toMatchObject({
      numero: 'PED-ANTICIPADO',
      tipo: 'anticipado',
      cliente: 'Alumno Prueba',
    });
    expect(tablero[1]?.detalle[0]).toMatchObject({ id: 42, nota: null, opciones: [] });
    expect(ejecutar).toHaveBeenCalledTimes(3);
  });

  it('devuelve lista vacía sin pedidos en flujo', async () => {
    ejecutar.mockResolvedValueOnce([[], []]);

    await expect(obtenerTablero()).resolves.toEqual([]);
    expect(ejecutar).toHaveBeenCalledTimes(1);
  });
});
