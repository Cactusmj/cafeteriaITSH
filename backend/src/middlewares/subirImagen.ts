import crypto from 'node:crypto';
import type { RequestHandler } from 'express';
import multer from 'multer';
import { DIRECTORIO_IMAGENES_PLATILLOS, asegurarDirectorioImagenes } from '../config/subidas.js';
import { ErrorAplicacion } from '../utils/errores.js';

const TAMANO_MAXIMO_BYTES = 5 * 1024 * 1024;

const EXTENSIONES_POR_TIPO = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
]);

const almacenamiento = multer.diskStorage({
  destination(_req, _file, cb) {
    try {
      asegurarDirectorioImagenes();
      cb(null, DIRECTORIO_IMAGENES_PLATILLOS);
    } catch (error) {
      cb(error as Error, DIRECTORIO_IMAGENES_PLATILLOS);
    }
  },
  filename(_req, file, cb) {
    const extension = EXTENSIONES_POR_TIPO.get(file.mimetype) ?? '';
    cb(null, `${crypto.randomUUID()}${extension}`);
  },
});

const cargador = multer({
  storage: almacenamiento,
  limits: { fileSize: TAMANO_MAXIMO_BYTES, files: 1 },
  fileFilter(_req, file, cb) {
    if (!EXTENSIONES_POR_TIPO.has(file.mimetype)) {
      cb(new ErrorAplicacion(400, 'ARCHIVO_INVALIDO', 'La imagen debe ser JPEG, PNG o WebP'));
      return;
    }
    cb(null, true);
  },
});

/** Acepta un archivo en el campo `imagen` y traduce los errores de multer. */
export const subirImagenPlatillo: RequestHandler = (req, res, next) => {
  cargador.single('imagen')(req, res, (error: unknown) => {
    if (!error) {
      next();
      return;
    }

    if (error instanceof multer.MulterError) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        next(
          new ErrorAplicacion(
            400,
            'ARCHIVO_DEMASIADO_GRANDE',
            'La imagen no puede superar los 5 MB',
          ),
        );
        return;
      }
      next(new ErrorAplicacion(400, 'VALIDACION', 'No se pudo procesar el archivo'));
      return;
    }

    next(error);
  });
};
