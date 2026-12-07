export const TAMANO_MAXIMO_IMAGEN_BYTES = 5 * 1024 * 1024

export const TIPOS_IMAGEN_PERMITIDOS = ['image/jpeg', 'image/png', 'image/webp'] as const
export type TipoImagenPermitido = (typeof TIPOS_IMAGEN_PERMITIDOS)[number]

export const MENSAJE_FORMATO_IMAGEN = 'La imagen debe ser JPEG, PNG o WebP'
export const MENSAJE_TAMANO_IMAGEN = 'La imagen no puede superar los 5 MB'

/** Devuelve el primer problema de la imagen o `null` si es válida. */
export function validarImagen(archivo: Pick<File, 'type' | 'size'>): string | null {
  if (!TIPOS_IMAGEN_PERMITIDOS.includes(archivo.type as TipoImagenPermitido)) {
    return MENSAJE_FORMATO_IMAGEN
  }
  if (archivo.size > TAMANO_MAXIMO_IMAGEN_BYTES) {
    return MENSAJE_TAMANO_IMAGEN
  }
  return null
}
