import { afterEach, describe, expect, it, vi } from 'vitest';
import os from 'node:os';
import path from 'node:path';

const CLAVE_UPLOADS = 'UPLOADS_DIR';

afterEach(() => {
  delete process.env[CLAVE_UPLOADS];
  vi.resetModules();
});

describe('configuración de subidas', () => {
  it('usa UPLOADS_DIR cuando está definido', async () => {
    const destino = path.join(os.tmpdir(), `cafeteria-subidas-${Date.now()}`);
    process.env[CLAVE_UPLOADS] = destino;
    vi.resetModules();

    const { DIRECTORIO_SUBIDAS, DIRECTORIO_IMAGENES_PLATILLOS } = await import(
      '../src/config/subidas.js'
    );

    expect(DIRECTORIO_SUBIDAS).toBe(path.resolve(destino));
    expect(DIRECTORIO_IMAGENES_PLATILLOS).toBe(path.join(path.resolve(destino), 'platillos'));
  });

  it('por defecto usa backend/uploads', async () => {
    delete process.env[CLAVE_UPLOADS];
    vi.resetModules();

    const { DIRECTORIO_SUBIDAS } = await import('../src/config/subidas.js');

    expect(DIRECTORIO_SUBIDAS.endsWith(path.join('backend', 'uploads'))).toBe(true);
  });
});

describe('rutas de imágenes', () => {
  it('genera y resuelve rutas válidas', async () => {
    vi.resetModules();
    const { DIRECTORIO_IMAGENES_PLATILLOS, rutaAbsolutaImagen, rutaPublicaImagen } = await import(
      '../src/config/subidas.js'
    );

    const publica = rutaPublicaImagen('foto.png');

    expect(publica).toBe('/uploads/platillos/foto.png');
    expect(rutaAbsolutaImagen(publica)).toBe(
      path.join(DIRECTORIO_IMAGENES_PLATILLOS, 'foto.png'),
    );
  });

  it('ignora rutas ajenas o nulas', async () => {
    vi.resetModules();
    const { rutaAbsolutaImagen } = await import('../src/config/subidas.js');

    expect(rutaAbsolutaImagen(null)).toBeNull();
    expect(rutaAbsolutaImagen('/otra-carpeta/foto.png')).toBeNull();
    expect(rutaAbsolutaImagen('/uploads/otra/foto.png')).toBeNull();
  });

  it('no falla al borrar un archivo inexistente', async () => {
    vi.resetModules();
    const { eliminarArchivoImagen } = await import('../src/config/subidas.js');

    await expect(eliminarArchivoImagen('/uploads/platillos/no-existe.png')).resolves.toBeUndefined();
    await expect(eliminarArchivoImagen(null)).resolves.toBeUndefined();
  });
});
