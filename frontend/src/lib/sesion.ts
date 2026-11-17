export type Rol = 'administrador' | 'cajero' | 'cocinero' | 'usuario'

export interface UsuarioSesion {
  id: number
  nombre: string
  correo: string
  rol: Rol
}

export interface SesionGuardada {
  token: string
  usuario: UsuarioSesion
}

export const CLAVE_TOKEN = 'cafeteria.token'
export const CLAVE_USUARIO = 'cafeteria.usuario'

const ROLES_VALIDOS: Rol[] = ['administrador', 'cajero', 'cocinero', 'usuario']

/** Evento emitido cuando la API rechaza el token de la sesión. */
export const EVENTO_SESION_EXPIRADA = 'cafeteria:sesion-expirada'

interface PayloadToken {
  exp?: number
}

export interface ResultadoLeerSesion {
  sesion: SesionGuardada | null
  expirada: boolean
  invalida: boolean
}

/** Comprueba que el usuario guardado tenga la forma esperada por la aplicación. */
export function esUsuarioSesion(valor: unknown): valor is UsuarioSesion {
  if (typeof valor !== 'object' || valor === null) {
    return false
  }
  const usuario = valor as Partial<UsuarioSesion>
  return (
    typeof usuario.id === 'number' &&
    Number.isInteger(usuario.id) &&
    usuario.id > 0 &&
    typeof usuario.nombre === 'string' &&
    usuario.nombre.trim().length > 0 &&
    typeof usuario.correo === 'string' &&
    usuario.correo.trim().length > 0 &&
    typeof usuario.rol === 'string' &&
    ROLES_VALIDOS.includes(usuario.rol as Rol)
  )
}

/** Ruta inicial según el rol del usuario. */
export const INICIO_POR_ROL: Record<Rol, string> = {
  administrador: '/admin',
  cajero: '/caja',
  cocinero: '/cocina',
  usuario: '/menu',
}

/** Persiste la sesión en el almacenamiento local. */
export function guardarSesion(token: string, usuario: UsuarioSesion): void {
  localStorage.setItem(CLAVE_TOKEN, token)
  localStorage.setItem(CLAVE_USUARIO, JSON.stringify(usuario))
}

function decodificarPayload(token: string): PayloadToken | null {
  const partes = token.split('.')
  if (partes.length !== 3 || !partes[1]) {
    return null
  }

  try {
    const base64 = partes[1].replace(/-/g, '+').replace(/_/g, '/')
    const relleno = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')
    const payload = JSON.parse(atob(relleno)) as unknown
    if (typeof payload !== 'object' || payload === null) {
      return null
    }
    return payload as PayloadToken
  } catch {
    return null
  }
}

/** Indica si un token JWT tiene una fecha de expiración futura. */
export function tokenVigente(token: string): boolean {
  const payload = decodificarPayload(token)
  return typeof payload?.exp === 'number' && payload.exp * 1000 > Date.now()
}

/**
 * Recupera la sesión y distingue entre ausencia de sesión y sesión inválida.
 * No modifica el almacenamiento para poder usarse como inicializador idempotente.
 */
export function leerSesionConEstado(): ResultadoLeerSesion {
  const token = localStorage.getItem(CLAVE_TOKEN)
  const crudo = localStorage.getItem(CLAVE_USUARIO)
  if (!token || !crudo) {
    return { sesion: null, expirada: false, invalida: false }
  }

  if (!tokenVigente(token)) {
    return { sesion: null, expirada: true, invalida: false }
  }

  try {
    const usuario = JSON.parse(crudo) as unknown
    if (!esUsuarioSesion(usuario)) {
      return { sesion: null, expirada: false, invalida: true }
    }
    return { sesion: { token, usuario }, expirada: false, invalida: false }
  } catch {
    return { sesion: null, expirada: false, invalida: true }
  }
}

/** Recupera la sesión guardada, o null si no hay o ya expiró. */
export function leerSesion(): SesionGuardada | null {
  return leerSesionConEstado().sesion
}

/** Elimina la sesión del almacenamiento local. */
export function limpiarSesion(): void {
  localStorage.removeItem(CLAVE_TOKEN)
  localStorage.removeItem(CLAVE_USUARIO)
}

/** Limpia la sesión rechazada por la API y notifica al proveedor de sesión. */
export function expirarSesion(tokenUsado?: string): void {
  const tokenGuardado = localStorage.getItem(CLAVE_TOKEN)
  if (tokenUsado && tokenGuardado && tokenGuardado !== tokenUsado) {
    return
  }

  const habiaToken = tokenGuardado !== null
  limpiarSesion()
  if (habiaToken && typeof window !== 'undefined') {
    window.dispatchEvent(new Event(EVENTO_SESION_EXPIRADA))
  }
}
