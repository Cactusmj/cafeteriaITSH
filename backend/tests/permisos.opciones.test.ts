import type { Server } from 'node:http';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/config/db.js', () => ({
  pool: { execute: vi.fn(), getConnection: vi.fn() },
}));

import { crearApp } from '../src/app.js';
import { pool } from '../src/config/db.js';
import { firmar } from '../src/utils/jwt.js';

const ejecutar = pool.execute as unknown as import('vitest').Mock;
const obtenerConexion = pool.getConnection as unknown as import('vitest').Mock;

let servidor: Server;
let base: string;

beforeAll(async () => {
  const app = crearApp();
  await new Promise<void>((resolver) => {
    servidor = app.listen(0, () => resolver());
  });
  const direccion = servidor.address();
  const puerto = typeof direccion === 'object' && direccion ? direccion.port : 0;
  base = `http://127.0.0.1:${puerto}`;
});

afterAll(() => {
  servidor.close();
});

beforeEach(() => {
  ejecutar.mockReset();
  obtenerConexion.mockReset();
});

function conToken(rol: string): Record<string, string> {
  return { Authorization: `Bearer ${firmar({ id: 1, rol })}` };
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

const RUTA = '/api/admin/platillos/10/opciones';

describe('protección de opciones de platillo', () => {
  it('GET responde 401 sin token', async () => {
    const respuesta = await fetch(`${base}${RUTA}`);
    expect(respuesta.status).toBe(401);
  });

  it('PUT responde 401 sin token', async () => {
    const respuesta = await fetch(`${base}${RUTA}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ grupos: [] }),
    });
    expect(respuesta.status).toBe(401);
  });

  it('GET y PUT responden 403 con cajero, cocinero y cliente', async () => {
    for (const rol of ['cajero', 'cocinero', 'usuario']) {
      const headers = conToken(rol);
      const get = await fetch(`${base}${RUTA}`, { headers });
      expect(get.status).toBe(403);

      const put = await fetch(`${base}${RUTA}`, {
        method: 'PUT',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ grupos: [] }),
      });
      expect(put.status).toBe(403);
    }
  });

  it('GET responde 200 al administrador', async () => {
    ejecutar
      .mockResolvedValueOnce([[{ id: 10, nombre: 'Torta de pollo' }], []])
      .mockResolvedValueOnce([[], []]);

    const respuesta = await fetch(`${base}${RUTA}`, { headers: conToken('administrador') });

    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toEqual({
      platillo: { id: 10, nombre: 'Torta de pollo' },
      grupos: [],
    });
  });

  it('PUT responde 200 al administrador', async () => {
    const conexion = conexionMock();
    conexion.execute
      .mockResolvedValueOnce([[{ id: 10 }], []])
      .mockResolvedValueOnce([{ affectedRows: 0 }, []]);
    obtenerConexion.mockResolvedValueOnce(conexion);
    ejecutar
      .mockResolvedValueOnce([[{ id: 10, nombre: 'Torta de pollo' }], []])
      .mockResolvedValueOnce([[], []]);

    const respuesta = await fetch(`${base}${RUTA}`, {
      method: 'PUT',
      headers: { ...conToken('administrador'), 'Content-Type': 'application/json' },
      body: JSON.stringify({ grupos: [] }),
    });

    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toEqual({
      platillo: { id: 10, nombre: 'Torta de pollo' },
      grupos: [],
    });
  });
});
