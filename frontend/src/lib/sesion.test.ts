import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  EVENTO_SESION_EXPIRADA,
  esUsuarioSesion,
  expirarSesion,
  leerSesion,
  leerSesionConEstado,
  tokenVigente,
} from './sesion'

function crearToken(exp?: number): string {
  const codificar = (valor: object) =>
    btoa(JSON.stringify(valor)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  const payload = exp === undefined ? { id: 1, rol: 'cajero' } : { id: 1, rol: 'cajero', exp }
  return `${codificar({ alg: 'HS256', typ: 'JWT' })}.${codificar(payload)}.firma`
}

function guardarSesionDePrueba(token: string): void {
  localStorage.setItem('cafeteria.token', token)
  localStorage.setItem(
    'cafeteria.usuario',
    JSON.stringify({ id: 1, nombre: 'Prueba', correo: 'prueba@itssh.edu.mx', rol: 'cajero' }),
  )
}

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('vigencia de la sesión', () => {
  it('acepta un token con expiración futura', () => {
    expect(tokenVigente(crearToken(Math.floor(Date.now() / 1000) + 60))).toBe(true)
  })

  it('rechaza un token vencido o sin expiración', () => {
    expect(tokenVigente(crearToken(Math.floor(Date.now() / 1000) - 60))).toBe(false)
    expect(tokenVigente(crearToken())).toBe(false)
    expect(tokenVigente('token-invalido')).toBe(false)
  })

  it('recupera una sesión vigente', () => {
    const token = crearToken(Math.floor(Date.now() / 1000) + 60)
    guardarSesionDePrueba(token)

    const resultado = leerSesionConEstado()

    expect(resultado.expirada).toBe(false)
    expect(resultado.sesion?.token).toBe(token)
    expect(resultado.sesion?.usuario.rol).toBe('cajero')
  })

  it('detecta una sesión vencida sin modificar el almacenamiento', () => {
    const token = crearToken(Math.floor(Date.now() / 1000) - 60)
    guardarSesionDePrueba(token)

    const resultado = leerSesionConEstado()

    expect(resultado).toEqual({ sesion: null, expirada: true, invalida: false })
    expect(localStorage.getItem('cafeteria.token')).toBe(token)
    expect(leerSesion()).toBeNull()
  })

  it('detecta una sesión con token malformado', () => {
    guardarSesionDePrueba('token-invalido')

    expect(leerSesionConEstado()).toEqual({ sesion: null, expirada: true, invalida: false })
  })

  it('detecta un usuario guardado con forma inválida', () => {
    localStorage.setItem('cafeteria.token', crearToken(Math.floor(Date.now() / 1000) + 60))
    localStorage.setItem(
      'cafeteria.usuario',
      JSON.stringify({ id: 1, nombre: '   ', correo: 'prueba@itssh.edu.mx', rol: 'cajero' }),
    )

    expect(leerSesionConEstado()).toEqual({ sesion: null, expirada: false, invalida: true })
  })

  it('rechaza usuarios con rol desconocido o datos incompletos', () => {
    expect(
      esUsuarioSesion({ id: 1, nombre: 'Prueba', correo: 'prueba@itssh.edu.mx', rol: 'otro' }),
    ).toBe(false)
    expect(esUsuarioSesion({ id: 1, nombre: 'Prueba', correo: 'prueba@itssh.edu.mx' })).toBe(false)
    expect(esUsuarioSesion({ id: 0, nombre: 'Prueba', correo: 'prueba@itssh.edu.mx', rol: 'cajero' })).toBe(false)
  })
})

describe('expiración notificada por la API', () => {
  it('limpia la sesión y emite el evento', () => {
    const token = crearToken(Math.floor(Date.now() / 1000) + 60)
    guardarSesionDePrueba(token)
    const oyente = vi.fn()
    window.addEventListener(EVENTO_SESION_EXPIRADA, oyente)

    expirarSesion(token)

    expect(localStorage.getItem('cafeteria.token')).toBeNull()
    expect(localStorage.getItem('cafeteria.usuario')).toBeNull()
    expect(oyente).toHaveBeenCalledTimes(1)
    window.removeEventListener(EVENTO_SESION_EXPIRADA, oyente)
  })

  it('no limpia una sesión más reciente que la petición rechazada', () => {
    const tokenViejo = crearToken(Math.floor(Date.now() / 1000) + 60)
    const tokenNuevo = crearToken(Math.floor(Date.now() / 1000) + 120)
    guardarSesionDePrueba(tokenNuevo)
    const oyente = vi.fn()
    window.addEventListener(EVENTO_SESION_EXPIRADA, oyente)

    expirarSesion(tokenViejo)

    expect(localStorage.getItem('cafeteria.token')).toBe(tokenNuevo)
    expect(oyente).not.toHaveBeenCalled()
    window.removeEventListener(EVENTO_SESION_EXPIRADA, oyente)
  })
})
