import { describe, expect, it } from 'vitest'
import html from '../index.html?raw'

describe('documento base', () => {
  it('declara español para evitar traducciones automáticas', () => {
    expect(html).toContain('<html lang="es">')
    expect(html).not.toContain('<html lang="en">')
  })
})
