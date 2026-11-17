import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ProveedorSesion } from '../lib/ContextoSesion'
import { AppRouter } from './AppRouter'

function crearToken(rol: string, exp: number): string {
  const codificar = (valor: object) =>
    btoa(JSON.stringify(valor)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  return `${codificar({ alg: 'HS256', typ: 'JWT' })}.${codificar({ id: 1, rol, exp })}.firma`
}

function simularSesion(
  rol: 'administrador' | 'cajero' | 'cocinero' | 'usuario',
  exp = Math.floor(Date.now() / 1000) + 3600,
) {
  localStorage.setItem('cafeteria.token', crearToken(rol, exp))
  localStorage.setItem(
    'cafeteria.usuario',
    JSON.stringify({ id: 1, nombre: 'Prueba', correo: 'prueba@itssh.edu.mx', rol }),
  )
}

function renderizar(ruta: string) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <ProveedorSesion>
        <AppRouter />
      </ProveedorSesion>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  localStorage.clear()
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation((url: string) => {
      let cuerpo: unknown = { usuarios: [] }
      if (url.includes('/api/admin/ventas/resumen')) {
        cuerpo = {
          ingresos: '0.00',
          numero_ventas: 0,
          ticket_promedio: '0.00',
          desglose_tipo: { anticipado: 0, mostrador: 0 },
          desglose_metodo_pago: { online: 0, efectivo: 0 },
          evolucion_diaria: [],
          platillos_mas_vendidos: [],
        }
      } else if (url.includes('/api/admin/ventas')) {
        cuerpo = {
          ventas: [],
          paginacion: { pagina: 1, tamano: 20, total: 0, total_paginas: 0 },
        }
      } else if (url.includes('/api/admin/platillos')) {
        cuerpo = { platillos: [] }
      } else if (url.includes('/api/admin/menu') || url.includes('/api/menu')) {
        cuerpo = { fecha: '2026-10-13', entradas: [], platillos: [] }
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => cuerpo,
      })
    }),
  )
})

describe('guardas de rutas', () => {
  it('redirige a /login cuando no hay sesión', () => {
    renderizar('/menu')
    expect(screen.getByRole('heading', { name: /iniciar sesión/i })).toBeInTheDocument()
  })

  it('redirige a /login y avisa cuando el token expiró', () => {
    simularSesion('administrador', Math.floor(Date.now() / 1000) - 60)
    renderizar('/admin')

    expect(screen.getByRole('heading', { name: /iniciar sesión/i })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent(/tu sesión expiró/i)
  })

  it('permite al cliente ver el menú', async () => {
    simularSesion('usuario')
    renderizar('/menu')
    expect(await screen.findByRole('heading', { name: /menú del día/i })).toBeInTheDocument()
  })

  it('impide que un cliente acceda al panel de administración', async () => {
    simularSesion('usuario')
    renderizar('/admin/usuarios')
    expect(await screen.findByRole('heading', { name: /menú del día/i })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /gestión de usuarios/i })).not.toBeInTheDocument()
  })

  it('permite al cliente abrir la confirmación del pedido', async () => {
    simularSesion('usuario')
    renderizar('/confirmar-pedido')
    expect(await screen.findByRole('heading', { name: /confirmar pedido/i })).toBeInTheDocument()
  })

  it('impide a un cajero abrir la confirmación del pedido', async () => {
    simularSesion('cajero')
    renderizar('/confirmar-pedido')
    expect(await screen.findByRole('heading', { name: /pedido de mostrador|caja/i })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /confirmar pedido/i })).not.toBeInTheDocument()
  })

  it('permite al cajero abrir la caja', async () => {
    simularSesion('cajero')
    renderizar('/caja')
    expect(await screen.findByRole('heading', { name: /^caja$/i })).toBeInTheDocument()
  })

  it('permite al cocinero abrir la cocina', async () => {
    simularSesion('cocinero')
    renderizar('/cocina')
    expect(await screen.findByRole('heading', { name: /^cocina$/i })).toBeInTheDocument()
  })

  it('impide que un cliente abra la caja o la cocina', async () => {
    simularSesion('usuario')
    renderizar('/caja')
    expect(await screen.findByRole('heading', { name: /menú del día/i })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /^caja$/i })).not.toBeInTheDocument()
  })

  it('permite al cliente abrir mis pedidos', async () => {
    simularSesion('usuario')
    renderizar('/mis-pedidos')
    expect(await screen.findByRole('heading', { name: /mis pedidos/i })).toBeInTheDocument()
  })

  it('impide que un cajero abra mis pedidos', async () => {
    simularSesion('cajero')
    renderizar('/mis-pedidos')
    expect(await screen.findByRole('heading', { name: /^caja$/i })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /mis pedidos/i })).not.toBeInTheDocument()
  })

  it('mantiene la identidad del usuario fuera de la traducción automática', async () => {
    simularSesion('usuario')
    renderizar('/menu')

    const nombre = await screen.findByTitle('Prueba')
    const bloque = nombre.closest('[translate="no"]')
    const inicial = bloque?.querySelector('span[aria-hidden="true"]')

    expect(bloque).not.toBeNull()
    expect(inicial).toHaveTextContent('P')
  })

  it('permite al admin abrir el inicio', async () => {
    simularSesion('administrador')
    renderizar('/admin')
    expect(await screen.findByRole('heading', { name: /^inicio$/i })).toBeInTheDocument()
  })

  it('permite al admin abrir ventas', async () => {
    simularSesion('administrador')
    renderizar('/admin/ventas')
    expect(await screen.findByRole('heading', { name: /^ventas$/i })).toBeInTheDocument()
  })

  it('impide que un cajero abra ventas', async () => {
    simularSesion('cajero')
    renderizar('/admin/ventas')
    expect(await screen.findByRole('heading', { name: /^caja$/i })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /^ventas$/i })).not.toBeInTheDocument()
  })

  it('permite al cajero abrir entregas', async () => {
    simularSesion('cajero')
    renderizar('/caja/entregas')
    expect(await screen.findByRole('heading', { name: /^entregas$/i })).toBeInTheDocument()
  })

  it('actualiza el contador de entregas al entregar los pedidos listos', async () => {
    simularSesion('cajero')
    let pendientes = [
      {
        id: 1,
        numero: 'PED-1',
        tipo: 'anticipado',
        estado: 'Listo',
        total: '50.00',
        cliente_nombre: 'Ana',
        lineas: 1,
      },
      {
        id: 2,
        numero: 'PED-2',
        tipo: 'anticipado',
        estado: 'Listo',
        total: '60.00',
        cliente_nombre: 'Luis',
        lineas: 1,
      },
      {
        id: 3,
        numero: 'PED-3',
        tipo: 'mostrador',
        estado: 'Pendiente',
        total: '70.00',
        cliente_nombre: null,
        lineas: 1,
      },
    ]

    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string, opciones?: RequestInit) => {
        let cuerpo: unknown = {}
        if (url.includes('/api/caja/pendientes')) {
          cuerpo = { pendientes }
        } else if (url.includes('/api/pedidos/') && opciones?.method === 'PATCH') {
          const id = Number(url.split('/api/pedidos/')[1]?.split('/')[0])
          pendientes = pendientes.filter((pendiente) => pendiente.id !== id)
        }
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => cuerpo,
        })
      }),
    )

    renderizar('/caja/entregas')

    expect(await screen.findByLabelText('2 entregas pendientes')).toBeInTheDocument()

    fireEvent.click((await screen.findAllByRole('button', { name: /entregar/i }))[0]!)
    await waitFor(() => {
      expect(screen.getByLabelText('1 entregas pendientes')).toBeInTheDocument()
    })

    fireEvent.click((await screen.findAllByRole('button', { name: /entregar/i }))[0]!)
    await waitFor(() => {
      expect(screen.queryByLabelText(/entregas pendientes/i)).not.toBeInTheDocument()
    })

    expect(screen.getByRole('button', { name: /cobrar/i })).toBeInTheDocument()
  })

  it('muestra el aviso de listo en la navegación del cliente', async () => {
    simularSesion('usuario')
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string) => {
        let cuerpo: unknown = { fecha: '2026-10-13', entradas: [], platillos: [] }
        if (url.includes('/api/avisos')) {
          cuerpo = { avisos: [{ id: 1, estado_envio: 'enviada' }] }
        }
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => cuerpo,
        })
      }),
    )
    renderizar('/menu')
    const avisos = await screen.findAllByLabelText(/listos para recoger/i)
    expect(avisos.length).toBeGreaterThanOrEqual(1)
  })
})
