import { expirarSesion } from './sesion'

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

interface ErrorApi {
  codigo: string
  mensaje: string
}

/** Error con el código HTTP y el código de negocio devuelto por la API. */
export class ErrorPeticion extends Error {
  readonly estado: number
  readonly codigo: string
  readonly mensaje: string

  constructor(estado: number, codigo: string, mensaje: string) {
    super(mensaje)
    this.name = 'ErrorPeticion'
    this.estado = estado
    this.codigo = codigo
    this.mensaje = mensaje
  }
}

interface OpcionesPeticion {
  metodo?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  cuerpo?: unknown
  token?: string | null
}

/** Resuelve una ruta relativa del backend contra la URL de la API. */
export function urlArchivo(ruta: string | null | undefined): string | null {
  if (!ruta) return null
  if (/^https?:\/\//.test(ruta)) return ruta
  const base = BASE_URL.replace(/\/$/, '')
  return `${base}${ruta.startsWith('/') ? '' : '/'}${ruta}`
}

/** Realiza una petición a la API y devuelve el cuerpo tipado. */
export async function api<T>(ruta: string, opciones: OpcionesPeticion = {}): Promise<T> {
  const { metodo = 'GET', cuerpo, token } = opciones
  const cabeceras: Record<string, string> = {}
  const esFormData = cuerpo instanceof FormData

  if (cuerpo !== undefined && !esFormData) {
    cabeceras['Content-Type'] = 'application/json'
  }
  if (token) {
    cabeceras.Authorization = `Bearer ${token}`
  }

  const respuesta = await fetch(`${BASE_URL}${ruta}`, {
    method: metodo,
    headers: cabeceras,
    body: cuerpo === undefined ? undefined : esFormData ? cuerpo : JSON.stringify(cuerpo),
  })

  if (respuesta.status === 204) {
    return undefined as T
  }

  const datos = (await respuesta.json().catch(() => null)) as { error?: ErrorApi } | null

  if (!respuesta.ok) {
    if (respuesta.status === 401 && token) {
      expirarSesion(token)
    }

    const error = datos?.error
    throw new ErrorPeticion(
      respuesta.status,
      error?.codigo ?? 'ERROR_DESCONOCIDO',
      error?.mensaje ?? 'Ocurrió un error inesperado',
    )
  }

  return datos as T
}
