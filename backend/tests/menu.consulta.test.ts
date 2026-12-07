import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/config/db.js', () => ({
  pool: { execute: vi.fn() },
}));

import { pool } from '../src/config/db.js';
import { obtenerMenuPublico } from '../src/services/menu.service.js';

const ejecutar = pool.execute as unknown as import('vitest').Mock;

beforeEach(() => {
  ejecutar.mockReset();
});

describe('menu.service.obtenerMenuPublico', () => {
  it('expone la disponibilidad efectiva (menú y platillo activos)', async () => {
    ejecutar
      .mockResolvedValueOnce([
        [
          {
            id: 10,
            platillo_id: 1,
            platillo: 'Enchiladas verdes',
            categoria: 'comidas',
            descripcion: 'Con arroz y frijoles',
            imagen_url: '/uploads/platillos/foto.jpg',
            precio: '65.00',
            disponible: 1,
            especial: 0,
            activo: 1,
          },
          {
            id: 11,
            platillo_id: 2,
            platillo: 'Jugo de naranja',
            categoria: 'bebidas',
            descripcion: null,
            imagen_url: null,
            precio: '25.00',
            disponible: 1,
            especial: 0,
            activo: 0,
          },
        ],
        [],
      ])
      .mockResolvedValueOnce([[], []]);

    const platillos = await obtenerMenuPublico('2026-10-13');

    expect(platillos).toHaveLength(2);
    expect(platillos[0]).toMatchObject({
      disponible: true,
      imagen_url: '/uploads/platillos/foto.jpg',
      opciones: [],
    });
    expect(platillos[1]).toMatchObject({
      disponible: false,
      imagen_url: null,
      opciones: [],
    });
  });

  it('incluye solo grupos y opciones activos de cada platillo', async () => {
    ejecutar
      .mockResolvedValueOnce([
        [
          {
            id: 10,
            platillo_id: 1,
            platillo: 'Torta de pollo',
            categoria: 'comidas',
            descripcion: null,
            imagen_url: '/uploads/platillos/torta.jpg',
            precio: '45.00',
            disponible: 1,
            especial: 0,
            activo: 1,
          },
          {
            id: 11,
            platillo_id: 2,
            platillo: 'Jugo de naranja',
            categoria: 'bebidas',
            descripcion: null,
            imagen_url: null,
            precio: '25.00',
            disponible: 1,
            especial: 0,
            activo: 1,
          },
        ],
        [],
      ])
      .mockResolvedValueOnce([
        [
          {
            platillo_id: 1,
            grupo_id: 1,
            grupo_nombre: 'Salsa',
            obligatorio: 1,
            permite_multiple: 0,
            opcion_id: 11,
            opcion_nombre: 'Roja',
          },
          {
            platillo_id: 1,
            grupo_id: 1,
            grupo_nombre: 'Salsa',
            obligatorio: 1,
            permite_multiple: 0,
            opcion_id: 12,
            opcion_nombre: 'Verde',
          },
        ],
        [],
      ]);

    const platillos = await obtenerMenuPublico('2026-10-13');

    expect(platillos[0]?.opciones).toEqual([
      {
        id: 1,
        nombre: 'Salsa',
        obligatorio: true,
        permite_multiple: false,
        opciones: [
          { id: 11, nombre: 'Roja' },
          { id: 12, nombre: 'Verde' },
        ],
      },
    ]);
    expect(platillos[1]?.opciones).toEqual([]);
    expect(ejecutar.mock.calls[1]?.[0]).toContain('g.activo = TRUE');
    expect(ejecutar.mock.calls[1]?.[0]).toContain('o.activo = TRUE');
  });

  it('devuelve lista vacía cuando no hay menú publicado', async () => {
    ejecutar.mockResolvedValueOnce([[], []]);

    const platillos = await obtenerMenuPublico('2000-01-01');
    expect(platillos).toEqual([]);
    expect(ejecutar).toHaveBeenCalledTimes(1);
  });
});
