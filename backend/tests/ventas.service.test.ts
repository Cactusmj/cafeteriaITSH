import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/config/db.js', () => ({
  pool: { execute: vi.fn() },
}));

import { pool } from '../src/config/db.js';
import {
  obtenerHistorialVentas,
  obtenerResumenVentas,
} from '../src/services/ventas.service.js';

const ejecutar = pool.execute as unknown as import('vitest').Mock;

const agregados = {
  ingresos: '630.00',
  numero_ventas: 2,
  anticipado: 1,
  mostrador: 1,
  online: 1,
  efectivo: 1,
};

beforeEach(() => {
  ejecutar.mockReset();
});

describe('ventas.service.obtenerResumenVentas', () => {
  it('calcula ingresos, conteos, ticket promedio y desgloses', async () => {
    ejecutar
      .mockResolvedValueOnce([[agregados], []])
      .mockResolvedValueOnce([[{ fecha: '2026-01-02', ingresos: '450.00' }], []])
      .mockResolvedValueOnce([[{ platillo: 'Café', cantidad: 3, ingresos: '150.00' }], []]);

    const resumen = await obtenerResumenVentas({ desde: '2026-01-01', hasta: '2026-01-03' });

    expect(resumen).toEqual({
      ingresos: '630.00',
      numero_ventas: 2,
      ticket_promedio: '315.00',
      desglose_tipo: { anticipado: 1, mostrador: 1 },
      desglose_metodo_pago: { online: 1, efectivo: 1 },
      evolucion_diaria: [
        { fecha: '2026-01-01', ingresos: '0.00' },
        { fecha: '2026-01-02', ingresos: '450.00' },
        { fecha: '2026-01-03', ingresos: '0.00' },
      ],
      platillos_mas_vendidos: [{ platillo: 'Café', cantidad: 3, ingresos: '150.00' }],
    });
  });

  it('devuelve ceros y la serie diaria completa cuando no hay ventas', async () => {
    ejecutar
      .mockResolvedValueOnce([
        [
          {
            ingresos: '0.00',
            numero_ventas: 0,
            anticipado: 0,
            mostrador: 0,
            online: 0,
            efectivo: 0,
          },
        ],
        [],
      ])
      .mockResolvedValueOnce([[], []])
      .mockResolvedValueOnce([[], []]);

    const resumen = await obtenerResumenVentas({ desde: '2026-01-01', hasta: '2026-01-02' });

    expect(resumen.ingresos).toBe('0.00');
    expect(resumen.numero_ventas).toBe(0);
    expect(resumen.ticket_promedio).toBe('0.00');
    expect(resumen.evolucion_diaria).toEqual([
      { fecha: '2026-01-01', ingresos: '0.00' },
      { fecha: '2026-01-02', ingresos: '0.00' },
    ]);
    expect(resumen.platillos_mas_vendidos).toEqual([]);
  });

  it('excluye cancelados y pedidos sin pago en la consulta', async () => {
    ejecutar
      .mockResolvedValueOnce([[agregados], []])
      .mockResolvedValueOnce([[], []])
      .mockResolvedValueOnce([[], []]);

    await obtenerResumenVentas({ desde: '2026-01-01', hasta: '2026-01-02' });

    const sql = String(ejecutar.mock.calls[0]?.[0]);
    expect(sql).toContain('FROM pago pg');
    expect(sql).toContain('INNER JOIN pedido pe');
    expect(sql).toContain("ep.nombre <> 'Cancelado'");
    expect(sql).toContain('pg.fecha >= ?');
    expect(sql).toContain('pg.fecha < ?');
  });

  it('aplica los filtros de tipo y estado en las tres consultas', async () => {
    ejecutar
      .mockResolvedValueOnce([[agregados], []])
      .mockResolvedValueOnce([[], []])
      .mockResolvedValueOnce([[], []]);

    await obtenerResumenVentas({
      desde: '2026-01-01',
      hasta: '2026-01-31',
      tipo: 'anticipado',
      estado: 'Pagado',
    });

    for (const llamada of ejecutar.mock.calls) {
      expect(llamada[1]).toEqual(['2026-01-01', '2026-02-01', 'anticipado', 'Pagado']);
      expect(String(llamada[0])).toContain('pe.tipo = ?');
      expect(String(llamada[0])).toContain('ep.nombre = ?');
    }
  });

  it('rechaza un rango mayor a 366 días sin consultar la base', async () => {
    await expect(
      obtenerResumenVentas({ desde: '2025-01-01', hasta: '2026-12-31' }),
    ).rejects.toMatchObject({ codigo: 'VALIDACION', estadoHttp: 400 });
    expect(ejecutar).not.toHaveBeenCalled();
  });
});

describe('ventas.service.obtenerHistorialVentas', () => {
  const ventaAnticipada = {
    id: 7,
    folio: 'PED-X1',
    fecha: new Date(2026, 0, 2, 14, 30),
    tipo: 'anticipado',
    estado: 'Pagado',
    metodo_pago: 'online',
    total: '450.00',
    cliente_id: 5,
    cliente_nombre: 'Ana Pérez',
    cliente_correo: 'ana@itssh.edu.mx',
  };

  it('pagina y ordena de la venta más reciente a la más antigua', async () => {
    ejecutar
      .mockResolvedValueOnce([[{ total: 42 }], []])
      .mockResolvedValueOnce([[ventaAnticipada], []]);

    const historial = await obtenerHistorialVentas({
      desde: '2026-01-01',
      hasta: '2026-01-31',
      pagina: 2,
      tamano: 10,
    });

    expect(historial.paginacion).toEqual({
      pagina: 2,
      tamano: 10,
      total: 42,
      total_paginas: 5,
    });
    expect(historial.ventas).toEqual([
      {
        id: 7,
        folio: 'PED-X1',
        fecha: '2026-01-02T14:30:00',
        cliente: { id: 5, nombre: 'Ana Pérez', correo: 'ana@itssh.edu.mx' },
        tipo: 'anticipado',
        estado: 'Pagado',
        metodo_pago: 'online',
        total: '450.00',
      },
    ]);

    const sql = String(ejecutar.mock.calls[1]?.[0]);
    expect(sql).toContain('ORDER BY pg.fecha DESC, pe.id DESC');
    expect(sql).toContain('LIMIT ? OFFSET ?');
    expect(ejecutar.mock.calls[1]?.[1]).toEqual([
      '2026-01-01',
      '2026-02-01',
      10,
      10,
    ]);
  });

  it('devuelve cliente null en ventas de mostrador', async () => {
    ejecutar
      .mockResolvedValueOnce([[{ total: 1 }], []])
      .mockResolvedValueOnce([
        [
          {
            ...ventaAnticipada,
            id: 8,
            folio: 'PED-X2',
            tipo: 'mostrador',
            metodo_pago: 'efectivo',
            cliente_id: null,
            cliente_nombre: null,
            cliente_correo: null,
          },
        ],
        [],
      ]);

    const historial = await obtenerHistorialVentas({
      desde: '2026-01-01',
      hasta: '2026-01-31',
      pagina: 1,
      tamano: 20,
    });

    expect(historial.ventas[0]?.cliente).toBeNull();
  });

  it('aplica filtros de tipo y estado y calcula cero páginas sin ventas', async () => {
    ejecutar
      .mockResolvedValueOnce([[{ total: 0 }], []])
      .mockResolvedValueOnce([[], []]);

    const historial = await obtenerHistorialVentas({
      desde: '2026-01-01',
      hasta: '2026-01-31',
      tipo: 'mostrador',
      estado: 'Entregado',
      pagina: 1,
      tamano: 20,
    });

    expect(historial.paginacion.total_paginas).toBe(0);
    expect(ejecutar.mock.calls[0]?.[1]).toEqual([
      '2026-01-01',
      '2026-02-01',
      'mostrador',
      'Entregado',
    ]);
    expect(ejecutar.mock.calls[1]?.[1]).toEqual([
      '2026-01-01',
      '2026-02-01',
      'mostrador',
      'Entregado',
      20,
      0,
    ]);
  });
});
