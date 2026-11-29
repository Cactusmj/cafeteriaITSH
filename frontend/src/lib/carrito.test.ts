import { describe, expect, it, beforeEach } from 'vitest'
import { agregarLinea, claveLinea, leerCarrito, totalCarrito, type LineaCarrito } from './carrito'

describe('carrito', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('genera clave normalizada por opciones y nota', () => {
    expect(claveLinea(10, [12, 11], '  Sin cebolla  ')).toBe('10|11,12|Sin cebolla')
    expect(claveLinea(10)).toBe('10||')
  })

  it('fusiona líneas con misma personalización', () => {
    const base: LineaCarrito[] = []
    const conUna = agregarLinea(base, { menu_dia_id: 10, platillo: 'Torta', precio: '45.00', opciones: [11], nota: 'Sin cebolla' })
    const conDos = agregarLinea(conUna, { menu_dia_id: 10, platillo: 'Torta', precio: '45.00', opciones: [11], nota: 'Sin cebolla' })
    expect(conDos).toHaveLength(1)
    expect(conDos[0]?.cantidad).toBe(2)
  })

  it('separa líneas con distinta personalización', () => {
    const base = agregarLinea([], { menu_dia_id: 10, platillo: 'Torta', precio: '45.00', opciones: [11] })
    const separadas = agregarLinea(base, { menu_dia_id: 10, platillo: 'Torta', precio: '45.00', opciones: [12] })
    expect(separadas).toHaveLength(2)
    expect(totalCarrito(separadas)).toBe('90.00')
  })

  it('lee carritos antiguos sin opciones/clave', () => {
    localStorage.setItem('cafeteria.carrito', JSON.stringify([{ menu_dia_id: 10, platillo: 'Torta', precio: '45.00', cantidad: 2 }]))
    const lineas = leerCarrito()
    expect(lineas[0]).toMatchObject({ menu_dia_id: 10, cantidad: 2, opciones: [] })
    expect(lineas[0]?.clave).toBe('10||')
  })
})
