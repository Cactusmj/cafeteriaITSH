import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ModalPersonalizar } from './ModalPersonalizar'

const platillo = {
  id: 1,
  platillo: 'Torta',
  precio: '45.00',
  opciones: [
    { id: 1, nombre: 'Salsa', obligatorio: true, permite_multiple: false, opciones: [{ id: 11, nombre: 'Roja' }, { id: 12, nombre: 'Verde' }] },
    { id: 2, nombre: 'Extras', obligatorio: false, permite_multiple: true, opciones: [{ id: 21, nombre: 'Queso' }, { id: 22, nombre: 'Crema' }] },
  ],
}

describe('ModalPersonalizar', () => {
  it('bloquea grupo obligatorio sin selección', async () => {
    const onAgregar = vi.fn()
    render(<ModalPersonalizar abierto platillo={platillo} onCerrar={() => {}} onAgregar={onAgregar} />)
    await userEvent.click(screen.getByRole('button', { name: 'Agregar al carrito' }))
    expect(onAgregar).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('Salsa')
  })

  it('permite única y múltiple y envía nota', async () => {
    const onAgregar = vi.fn()
    render(<ModalPersonalizar abierto platillo={platillo} onCerrar={() => {}} onAgregar={onAgregar} />)
    await userEvent.click(screen.getByLabelText('Roja'))
    await userEvent.click(screen.getByLabelText('Verde'))
    await userEvent.click(screen.getByLabelText('Queso'))
    await userEvent.click(screen.getByLabelText('Crema'))
    await userEvent.type(screen.getByLabelText(/Nota para cocina/i), 'Sin cebolla')
    await userEvent.click(screen.getByRole('button', { name: 'Agregar al carrito' }))
    expect(onAgregar).toHaveBeenCalledWith({ opciones: [12, 21, 22], nota: 'Sin cebolla' })
  })
})
