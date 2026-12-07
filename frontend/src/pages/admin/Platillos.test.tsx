import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ProveedorSesion } from '../../lib/ContextoSesion'
import { api } from '../../lib/api'
import { TAMANO_MAXIMO_IMAGEN_BYTES } from '../../lib/imagenes'
import { Platillos } from './Platillos'

vi.mock('../../lib/api', async (importOriginal) => {
  const original = await importOriginal<typeof import('../../lib/api')>()
  return { ...original, api: vi.fn() }
})

function crearToken(): string {
  const codificar = (valor: object) =>
    btoa(JSON.stringify(valor)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  return `${codificar({ alg: 'HS256', typ: 'JWT' })}.${codificar({
    id: 1,
    rol: 'administrador',
    exp: Math.floor(Date.now() / 1000) + 60,
  })}.firma`
}

function renderizarPlatillos() {
  return render(
    <ProveedorSesion>
      <Platillos />
    </ProveedorSesion>,
  )
}

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem('cafeteria.token', crearToken())
  localStorage.setItem(
    'cafeteria.usuario',
    JSON.stringify({
      id: 1,
      nombre: 'Prueba',
      correo: 'admin@cafeteria-itsh.mx',
      rol: 'administrador',
    }),
  )
  vi.mocked(api).mockImplementation(async () =>
    ({
      platillos: [
        {
          id: 1,
          nombre: 'Torta',
          categoria: 'comidas',
          descripcion: null,
          imagen_url: null,
          activo: true,
        },
      ],
    }) as never,
  )
})

afterEach(() => {
  vi.clearAllMocks()
})

describe('Platillos avisos de imagen', () => {
  it('muestra junto al platillo un archivo que supera los 5 MB', async () => {
    const { container } = renderizarPlatillos()
    await screen.findByText('Torta')

    const archivo = new File(['x'], 'grande.png', { type: 'image/png' })
    Object.defineProperty(archivo, 'size', { value: TAMANO_MAXIMO_IMAGEN_BYTES + 1 })
    const entrada = container.querySelector('input[type="file"]')
    if (!entrada) throw new Error('No se encontró el campo de imagen')

    fireEvent.change(entrada, { target: { files: [archivo] } })

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('La imagen no puede superar los 5 MB')
    })
    expect(api).not.toHaveBeenCalledWith(
      '/api/admin/platillos/1/imagen',
      expect.objectContaining({ metodo: 'POST' }),
    )
  })

  it('muestra junto al platillo un formato no permitido', async () => {
    const { container } = renderizarPlatillos()
    await screen.findByText('Torta')

    const archivo = new File(['x'], 'animado.gif', { type: 'image/gif' })
    const entrada = container.querySelector('input[type="file"]')
    if (!entrada) throw new Error('No se encontró el campo de imagen')

    fireEvent.change(entrada, { target: { files: [archivo] } })

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('La imagen debe ser JPEG, PNG o WebP')
    })
  })
})
