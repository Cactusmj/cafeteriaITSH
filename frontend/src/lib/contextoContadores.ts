import { createContext, useContext } from 'react'

export interface ValorContadores {
  refrescarContadores: () => Promise<void>
}

export const ContextoContadores = createContext<ValorContadores | null>(null)

export function useContadores(): ValorContadores | null {
  return useContext(ContextoContadores)
}
