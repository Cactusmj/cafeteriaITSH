const CLAVE_CARRITO = 'cafeteria.carrito'
const CLAVE_PEDIDO = 'cafeteria.clavePedido'

export interface LineaCarrito {
  menu_dia_id: number
  platillo: string
  precio: string
  cantidad: number
  opciones: number[]
  nota?: string
  clave: string
}

export interface AgregarLineaCarrito {
  menu_dia_id: number
  platillo: string
  precio: string
  opciones?: number[]
  nota?: string
}

function normalizarNota(nota?: string): string | undefined {
  const limpia = nota?.trim()
  if (!limpia) return undefined
  return limpia.slice(0, 200)
}

export function claveLinea(menuDiaId: number, opciones: number[] = [], nota?: string): string {
  const opcionesNormalizadas = [...opciones].sort((a, b) => a - b).join(',')
  const notaNormalizada = normalizarNota(nota) ?? ''
  return `${menuDiaId}|${opcionesNormalizadas}|${notaNormalizada}`
}

function normalizarLinea(linea: Partial<LineaCarrito> & Pick<LineaCarrito, 'menu_dia_id' | 'platillo' | 'precio' | 'cantidad'>): LineaCarrito {
  const opciones = Array.isArray(linea.opciones) ? linea.opciones.filter((id): id is number => Number.isInteger(id) && id > 0) : []
  const nota = normalizarNota(linea.nota)
  return {
    menu_dia_id: linea.menu_dia_id,
    platillo: linea.platillo,
    precio: linea.precio,
    cantidad: Math.max(1, Number(linea.cantidad) || 1),
    opciones,
    ...(nota ? { nota } : {}),
    clave: linea.clave || claveLinea(linea.menu_dia_id, opciones, nota),
  }
}

/** Lee el carrito persistido (vacío si no hay o está corrupto). */
export function leerCarrito(): LineaCarrito[] {
  const crudo = localStorage.getItem(CLAVE_CARRITO)
  if (!crudo) {
    return []
  }
  try {
    const lineas = JSON.parse(crudo) as Array<Partial<LineaCarrito> & Pick<LineaCarrito, 'menu_dia_id' | 'platillo' | 'precio' | 'cantidad'>>
    return Array.isArray(lineas) ? lineas.map(normalizarLinea) : []
  } catch {
    return []
  }
}

/** Persiste el carrito completo. */
export function guardarCarrito(lineas: LineaCarrito[]): void {
  if (lineas.length === 0) {
    localStorage.removeItem(CLAVE_CARRITO)
    return
  }
  localStorage.setItem(CLAVE_CARRITO, JSON.stringify(lineas.map(normalizarLinea)))
}

/** Vacía el carrito. */
export function limpiarCarrito(): void {
  localStorage.removeItem(CLAVE_CARRITO)
}

export function agregarLinea(carrito: LineaCarrito[], entrada: AgregarLineaCarrito): LineaCarrito[] {
  const linea = normalizarLinea({ ...entrada, cantidad: 1 })
  const existente = carrito.find((item) => item.clave === linea.clave)
  if (existente) {
    return carrito.map((item) => (item.clave === linea.clave ? { ...item, cantidad: item.cantidad + 1 } : item))
  }
  return [...carrito, linea]
}

/** Suma del carrito con dos decimales. */
export function totalCarrito(lineas: LineaCarrito[]): string {
  const total = lineas.reduce((acumulado, linea) => acumulado + Number(linea.precio) * linea.cantidad, 0)
  return total.toFixed(2)
}

/**
 * Clave de idempotencia del pedido en curso: se reutiliza en los reintentos
 * para que el servidor no cree pedidos duplicados (FR-010).
 */
export function leerClavePedido(): string {
  const existente = localStorage.getItem(CLAVE_PEDIDO)
  if (existente) {
    return existente
  }
  const nueva = crypto.randomUUID()
  localStorage.setItem(CLAVE_PEDIDO, nueva)
  return nueva
}

/** Elimina la clave de idempotencia (tras un pago exitoso). */
export function limpiarClavePedido(): void {
  localStorage.removeItem(CLAVE_PEDIDO)
}
