/** Lista fija de categorías (espejo de backend/src/config/categorias.ts). */
export const CATEGORIAS = ['comidas', 'bebidas', 'postres', 'complementos'] as const

export type Categoria = (typeof CATEGORIAS)[number]

export const ETIQUETA_CATEGORIA: Record<Categoria, string> = {
  comidas: 'Comidas',
  bebidas: 'Bebidas',
  postres: 'Postres',
  complementos: 'Complementos',
}

const LEGACY: Record<string, Categoria> = {
  comida: 'comidas',
  comidas: 'comidas',
  bebida: 'bebidas',
  bebidas: 'bebidas',
  postre: 'postres',
  postres: 'postres',
  complemento: 'complementos',
  complementos: 'complementos',
}

/** Normaliza categorías legacy (mayúsculas/singular) a la forma canónica. */
export function normalizarCategoria(valor: string | null | undefined): Categoria {
  if (!valor) return 'comidas'
  return LEGACY[valor.trim().toLowerCase()] ?? 'comidas'
}
