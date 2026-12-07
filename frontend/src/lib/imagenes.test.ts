import { describe, expect, it } from 'vitest'
import {
  MENSAJE_FORMATO_IMAGEN,
  MENSAJE_TAMANO_IMAGEN,
  TAMANO_MAXIMO_IMAGEN_BYTES,
  validarImagen,
} from './imagenes'

describe('validarImagen', () => {
  it('acepta JPEG, PNG y WebP', () => {
    expect(validarImagen({ type: 'image/jpeg', size: 1024 })).toBeNull()
    expect(validarImagen({ type: 'image/png', size: 1024 })).toBeNull()
    expect(validarImagen({ type: 'image/webp', size: 1024 })).toBeNull()
  })

  it('rechaza formatos no permitidos', () => {
    expect(validarImagen({ type: 'image/gif', size: 1024 })).toBe(MENSAJE_FORMATO_IMAGEN)
    expect(validarImagen({ type: 'image/heic', size: 1024 })).toBe(MENSAJE_FORMATO_IMAGEN)
    expect(validarImagen({ type: '', size: 1024 })).toBe(MENSAJE_FORMATO_IMAGEN)
  })

  it('acepta justo el límite de 5 MB', () => {
    expect(validarImagen({ type: 'image/png', size: TAMANO_MAXIMO_IMAGEN_BYTES })).toBeNull()
  })

  it('rechaza un byte más que el límite', () => {
    expect(validarImagen({ type: 'image/png', size: TAMANO_MAXIMO_IMAGEN_BYTES + 1 })).toBe(
      MENSAJE_TAMANO_IMAGEN,
    )
  })
})
