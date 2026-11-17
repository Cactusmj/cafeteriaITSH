import { act, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ProveedorSesion } from '../../lib/ContextoSesion'
import { expirarSesion } from '../../lib/sesion'
import { Login } from './Login'

function crearToken(exp = Math.floor(Date.now() / 1000) + 60): string {
  const codificar = (valor: object) =>
    btoa(JSON.stringify(valor)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  return `${codificar({ alg: 'HS256', typ: 'JWT' })}.${codificar({
    id: 1,
    rol: 'administrador',
    exp,
  })}.firma`
}

function renderizarLogin() {
  return render(
    <MemoryRouter>
      <ProveedorSesion>
        <Login />
      </ProveedorSesion>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  localStorage.clear()
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('sin red')))
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Login identidad institucional', () => {
  it('usa tipografía de títulos, botón primario verde y campos del sistema', () => {
    renderizarLogin()
    expect(screen.getByRole('heading', { name: /iniciar sesión/i })).toHaveClass('font-heading')
    expect(screen.getByRole('button', { name: 'Ingresar' })).toHaveClass('bg-primary', 'text-on-primary')
    expect(screen.getByLabelText('Correo')).toHaveClass('border-outline')
  })

  it('limpia una sesión vencida al cargar y muestra el aviso', () => {
    localStorage.setItem('cafeteria.token', crearToken(Math.floor(Date.now() / 1000) - 60))
    localStorage.setItem(
      'cafeteria.usuario',
      JSON.stringify({ id: 1, nombre: 'Prueba', correo: 'prueba@itssh.edu.mx', rol: 'administrador' }),
    )

    renderizarLogin()

    expect(screen.getByRole('alert')).toHaveTextContent(/tu sesión expiró/i)
    expect(localStorage.getItem('cafeteria.token')).toBeNull()
    expect(localStorage.getItem('cafeteria.usuario')).toBeNull()
  })

  it('avisa cuando el contexto recibe una sesión expirada', () => {
    const token = crearToken()
    localStorage.setItem('cafeteria.token', token)
    localStorage.setItem(
      'cafeteria.usuario',
      JSON.stringify({ id: 1, nombre: 'Prueba', correo: 'prueba@itssh.edu.mx', rol: 'administrador' }),
    )
    renderizarLogin()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    act(() => {
      expirarSesion(token)
    })

    expect(screen.getByRole('alert')).toHaveTextContent(/tu sesión expiró/i)
  })
})
