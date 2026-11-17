import { act, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ProveedorSesion } from './ContextoSesion'
import { CLAVE_TOKEN, CLAVE_USUARIO } from './sesion'
import { useSesion } from './useSesion'

function crearToken(exp = Math.floor(Date.now() / 1000) + 3600): string {
  const codificar = (valor: object) =>
    btoa(JSON.stringify(valor)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  return `${codificar({ alg: 'HS256', typ: 'JWT' })}.${codificar({
    id: 1,
    rol: 'cajero',
    exp,
  })}.firma`
}

function guardarSesion(
  token: string,
  usuario: { id: number; nombre: string; correo: string; rol: string },
): void {
  localStorage.setItem(CLAVE_TOKEN, token)
  localStorage.setItem(CLAVE_USUARIO, JSON.stringify(usuario))
}

function Perfil() {
  const { usuario } = useSesion()
  return <p>{usuario ? `${usuario.nombre}:${usuario.rol}` : 'sin sesión'}</p>
}

function renderizarProveedor() {
  return render(
    <ProveedorSesion>
      <Perfil />
    </ProveedorSesion>,
  )
}

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('ProveedorSesion', () => {
  it('actualiza nombre y rol con /api/auth/me', async () => {
    guardarSesion(crearToken(), {
      id: 1,
      nombre: 'Nombre viejo',
      correo: 'prueba@itssh.edu.mx',
      rol: 'cajero',
    })
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          usuario: {
            id: 1,
            nombre: 'Nombre actualizado',
            correo: 'prueba@itssh.edu.mx',
            rol: 'cocinero',
          },
        }),
      }),
    )

    renderizarProveedor()

    expect(await screen.findByText('Nombre actualizado:cocinero')).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem(CLAVE_USUARIO) ?? '{}')).toMatchObject({
      nombre: 'Nombre actualizado',
      rol: 'cocinero',
    })
  })

  it('conserva la sesión local si /api/auth/me falla por red', async () => {
    guardarSesion(crearToken(), {
      id: 1,
      nombre: 'Prueba',
      correo: 'prueba@itssh.edu.mx',
      rol: 'cajero',
    })
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('sin red')))

    renderizarProveedor()

    expect(await screen.findByText('Prueba:cajero')).toBeInTheDocument()
    expect(localStorage.getItem(CLAVE_TOKEN)).not.toBeNull()
  })

  it('sincroniza la sesión cuando cambia en otra pestaña', async () => {
    const tokenA = crearToken()
    const tokenB = crearToken(Math.floor(Date.now() / 1000) + 7200)
    guardarSesion(tokenA, {
      id: 1,
      nombre: 'Usuario A',
      correo: 'a@itssh.edu.mx',
      rol: 'cajero',
    })
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('sin red')))

    renderizarProveedor()
    expect(await screen.findByText('Usuario A:cajero')).toBeInTheDocument()

    act(() => {
      guardarSesion(tokenB, {
        id: 2,
        nombre: 'Usuario B',
        correo: 'b@itssh.edu.mx',
        rol: 'cocinero',
      })
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: CLAVE_TOKEN,
          newValue: tokenB,
        }),
      )
    })

    expect(await screen.findByText('Usuario B:cocinero')).toBeInTheDocument()
  })

  it('descarta una sesión con usuario corrupto', async () => {
    localStorage.setItem(CLAVE_TOKEN, crearToken())
    localStorage.setItem(CLAVE_USUARIO, JSON.stringify({ id: 1, nombre: '' }))
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('sin red')))

    renderizarProveedor()

    expect(await screen.findByText('sin sesión')).toBeInTheDocument()
    await waitFor(() => {
      expect(localStorage.getItem(CLAVE_TOKEN)).toBeNull()
      expect(localStorage.getItem(CLAVE_USUARIO)).toBeNull()
    })
  })
})
