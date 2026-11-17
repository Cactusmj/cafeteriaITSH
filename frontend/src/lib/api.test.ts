import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, ErrorPeticion } from './api'
import { EVENTO_SESION_EXPIRADA } from './sesion'

function crearToken(): string {
  const codificar = (valor: object) =>
    btoa(JSON.stringify(valor)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  return `${codificar({ alg: 'HS256', typ: 'JWT' })}.${codificar({
    id: 1,
    rol: 'administrador',
    exp: Math.floor(Date.now() / 1000) + 60,
  })}.firma`
}

function guardarSesionDePrueba(token: string): void {
  localStorage.setItem('cafeteria.token', token)
  localStorage.setItem(
    'cafeteria.usuario',
    JSON.stringify({ id: 1, nombre: 'Prueba', correo: 'prueba@itssh.edu.mx', rol: 'administrador' }),
  )
}

function respuestaNoAutorizada() {
  return {
    ok: false,
    status: 401,
    json: async () => ({
      error: { codigo: 'NO_AUTORIZADO', mensaje: 'Token inválido o expirado' },
    }),
  }
}

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('manejo global de 401', () => {
  it('limpia la sesión cuando una petición con token recibe 401', async () => {
    const token = crearToken()
    guardarSesionDePrueba(token)
    const oyente = vi.fn()
    window.addEventListener(EVENTO_SESION_EXPIRADA, oyente)
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respuestaNoAutorizada()))

    await expect(api('/api/admin/usuarios', { token })).rejects.toBeInstanceOf(ErrorPeticion)

    expect(localStorage.getItem('cafeteria.token')).toBeNull()
    expect(localStorage.getItem('cafeteria.usuario')).toBeNull()
    expect(oyente).toHaveBeenCalledTimes(1)
    window.removeEventListener(EVENTO_SESION_EXPIRADA, oyente)
  })

  it('no limpia la sesión cuando el 401 no lleva token, como en el login', async () => {
    guardarSesionDePrueba(crearToken())
    const oyente = vi.fn()
    window.addEventListener(EVENTO_SESION_EXPIRADA, oyente)
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respuestaNoAutorizada()))

    await expect(
      api('/api/auth/login', { metodo: 'POST', cuerpo: { correo: 'x', password: 'y' } }),
    ).rejects.toMatchObject({ estado: 401 })

    expect(localStorage.getItem('cafeteria.token')).not.toBeNull()
    expect(oyente).not.toHaveBeenCalled()
    window.removeEventListener(EVENTO_SESION_EXPIRADA, oyente)
  })
})
