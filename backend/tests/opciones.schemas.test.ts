import { describe, expect, it } from 'vitest';
import { esquemaConfiguracionOpciones } from '../src/schemas/opciones.schemas.js';

function grupo(overrides: Record<string, unknown> = {}) {
  return {
    nombre: 'Salsa',
    obligatorio: true,
    permite_multiple: false,
    orden: 1,
    activo: true,
    opciones: [{ nombre: 'Roja', orden: 1, activo: true }],
    ...overrides,
  };
}

function configuracion(grupos: unknown[]) {
  return { grupos };
}

describe('opciones.schemas', () => {
  it('acepta una configuración válida y aplica valores por defecto', () => {
    const resultado = esquemaConfiguracionOpciones.safeParse(
      configuracion([
        {
          nombre: 'Salsa',
          opciones: [{ nombre: 'Roja' }],
        },
      ]),
    );

    expect(resultado.success).toBe(true);
    if (!resultado.success) return;

    expect(resultado.data.grupos[0]).toMatchObject({
      nombre: 'Salsa',
      obligatorio: false,
      permite_multiple: false,
      orden: 0,
      activo: true,
    });
    expect(resultado.data.grupos[0]?.opciones[0]).toMatchObject({
      nombre: 'Roja',
      orden: 0,
      activo: true,
    });
  });

  it('rechaza nombres vacíos', () => {
    const resultado = esquemaConfiguracionOpciones.safeParse(
      configuracion([grupo({ nombre: '   ' })]),
    );

    expect(resultado.success).toBe(false);
  });

  it('rechaza nombres de grupo duplicados sin distinguir mayúsculas', () => {
    const resultado = esquemaConfiguracionOpciones.safeParse(
      configuracion([grupo({ nombre: 'Salsa' }), grupo({ nombre: 'salsa' })]),
    );

    expect(resultado.success).toBe(false);
  });

  it('rechaza nombres de opción duplicados dentro de un grupo', () => {
    const resultado = esquemaConfiguracionOpciones.safeParse(
      configuracion([
        grupo({
          opciones: [
            { nombre: 'Roja', orden: 1, activo: true },
            { nombre: 'roja', orden: 2, activo: true },
          ],
        }),
      ]),
    );

    expect(resultado.success).toBe(false);
  });

  it('rechaza más de 10 grupos', () => {
    const grupos = Array.from({ length: 11 }, (_, indice) =>
      grupo({ nombre: `Grupo ${indice + 1}` }),
    );

    const resultado = esquemaConfiguracionOpciones.safeParse(configuracion(grupos));
    expect(resultado.success).toBe(false);
  });

  it('rechaza más de 20 opciones por grupo', () => {
    const opciones = Array.from({ length: 21 }, (_, indice) => ({
      nombre: `Opción ${indice + 1}`,
      orden: indice,
      activo: true,
    }));

    const resultado = esquemaConfiguracionOpciones.safeParse(
      configuracion([grupo({ opciones })]),
    );
    expect(resultado.success).toBe(false);
  });

  it('rechaza un grupo activo sin opciones activas', () => {
    const resultado = esquemaConfiguracionOpciones.safeParse(
      configuracion([
        grupo({
          activo: true,
          opciones: [{ nombre: 'Roja', orden: 1, activo: false }],
        }),
      ]),
    );

    expect(resultado.success).toBe(false);
  });

  it('permite un grupo inactivo sin opciones activas', () => {
    const resultado = esquemaConfiguracionOpciones.safeParse(
      configuracion([
        grupo({
          activo: false,
          opciones: [{ nombre: 'Roja', orden: 1, activo: false }],
        }),
      ]),
    );

    expect(resultado.success).toBe(true);
  });

  it('rechaza un orden negativo', () => {
    const resultado = esquemaConfiguracionOpciones.safeParse(
      configuracion([grupo({ orden: -1 })]),
    );

    expect(resultado.success).toBe(false);
  });

  it('no conserva precio_extra en la v1', () => {
    const resultado = esquemaConfiguracionOpciones.safeParse(
      configuracion([
        grupo({
          opciones: [{ nombre: 'Roja', orden: 1, activo: true, precio_extra: 10 }],
        }),
      ]),
    );

    expect(resultado.success).toBe(true);
    if (!resultado.success) return;
    expect(resultado.data.grupos[0]?.opciones[0]).not.toHaveProperty('precio_extra');
  });
});
