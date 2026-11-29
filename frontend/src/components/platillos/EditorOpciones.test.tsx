import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { EditorOpciones } from './EditorOpciones'

vi.mock('../../lib/api', () => ({ api: vi.fn(), ErrorPeticion: class extends Error { mensaje = 'err' } }))
import { api } from '../../lib/api'
const apiMock = vi.mocked(api)

describe('EditorOpciones', () => {
  beforeEach(() => { apiMock.mockReset() })

  it('carga, agrega grupo y guarda', async () => {
    apiMock.mockResolvedValueOnce({ platillo: { id: 1, nombre: 'Torta' }, grupos: [] })
    apiMock.mockResolvedValueOnce({ platillo: { id: 1, nombre: 'Torta' }, grupos: [] })
    const onCerrar = vi.fn()
    render(<EditorOpciones platilloId={1} platilloNombre="Torta" token="t" onCerrar={onCerrar} />)
    await screen.findByText('Opciones: Torta')
    await userEvent.click(screen.getByRole('button', { name: 'Agregar grupo' }))
    await userEvent.type(screen.getByLabelText('Nombre del grupo'), 'Salsa')
    await userEvent.type(screen.getByLabelText('Opción 1'), 'Roja')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar opciones' }))
    expect(apiMock).toHaveBeenLastCalledWith('/api/admin/platillos/1/opciones', expect.objectContaining({ metodo: 'PUT' }))
  })
})
