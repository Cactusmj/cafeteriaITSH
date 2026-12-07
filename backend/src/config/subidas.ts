import { mkdirSync } from 'node:fs';
import { unlink } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from './env.js';

const directorioActual = path.dirname(fileURLToPath(import.meta.url));

/**
 * Raíz del paquete backend. En desarrollo el archivo vive en `src/config`;
 * al compilar queda en `dist/src/config`, así que se descarta `dist` cuando
 * aparece para que ambos entornos usen la misma carpeta de subidas.
 */
const candidatoRaiz = path.resolve(directorioActual, '../..');
const raizBackend =
  path.basename(candidatoRaiz) === 'dist' ? path.resolve(candidatoRaiz, '..') : candidatoRaiz;

/**
 * Raíz de archivos subidos. `UPLOADS_DIR` permite apuntar a un volumen
 * persistente en despliegue; si no se define, usa `backend/uploads`.
 * La carpeta queda fuera de `src` y no se versiona.
 */
export const DIRECTORIO_SUBIDAS = env.uploadsDir
  ? path.resolve(env.uploadsDir)
  : path.join(raizBackend, 'uploads');

/** Carpeta donde viven las imágenes de platillos. */
export const DIRECTORIO_IMAGENES_PLATILLOS = path.join(DIRECTORIO_SUBIDAS, 'platillos');

/** Prefijo público con el que se sirven las imágenes. */
export const PREFIJO_IMAGENES_PLATILLOS = '/uploads/platillos';

/** Crea la carpeta de imágenes si no existe. */
export function asegurarDirectorioImagenes(): void {
  mkdirSync(DIRECTORIO_IMAGENES_PLATILLOS, { recursive: true });
}

/** Construye la ruta pública de un archivo recién guardado. */
export function rutaPublicaImagen(nombreArchivo: string): string {
  return `${PREFIJO_IMAGENES_PLATILLOS}/${nombreArchivo}`;
}

/**
 * Traduce una ruta pública de imagen a su archivo en disco.
 * Devuelve `null` si la ruta no pertenece a la carpeta de imágenes.
 */
export function rutaAbsolutaImagen(rutaPublica: string | null): string | null {
  if (!rutaPublica || !rutaPublica.startsWith(`${PREFIJO_IMAGENES_PLATILLOS}/`)) {
    return null;
  }
  const nombreArchivo = path.basename(rutaPublica);
  if (!nombreArchivo) {
    return null;
  }
  return path.join(DIRECTORIO_IMAGENES_PLATILLOS, nombreArchivo);
}

/** Elimina el archivo de una imagen; ignora rutas ajenas o ya inexistentes. */
export async function eliminarArchivoImagen(rutaPublica: string | null): Promise<void> {
  const rutaAbsoluta = rutaAbsolutaImagen(rutaPublica);
  if (!rutaAbsoluta) {
    return;
  }
  try {
    await unlink(rutaAbsoluta);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw error;
    }
  }
}
