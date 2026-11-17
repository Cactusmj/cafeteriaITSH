import type { Server } from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { crearApp } from '../src/app.js';
import { firmar } from '../src/utils/jwt.js';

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

function conToken(rol: string): Record<string, string> {
  return { Authorization: `Bearer ${firmar({ id: 1, rol })}` };
}

const RUTAS = ['/api/admin/ventas/resumen', '/api/admin/ventas'];

describe('protección del historial de ventas', () => {
  for (const ruta of RUTAS) {
    it(`${ruta} responde 401 sin token`, async () => {
      const respuesta = await fetch(`${base}${ruta}`);
      expect(respuesta.status).toBe(401);
    });

    it(`${ruta} responde 403 con cajero, cocinero y cliente`, async () => {
      for (const rol of ['cajero', 'cocinero', 'usuario']) {
        const respuesta = await fetch(`${base}${ruta}`, { headers: conToken(rol) });
        expect(respuesta.status).toBe(403);
      }
    });
  }
});
