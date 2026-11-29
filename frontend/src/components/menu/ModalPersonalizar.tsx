import { useEffect, useState } from 'react'
import { Boton } from '../ui/Boton'
import { Tarjeta } from '../ui/Tarjeta'

export interface OpcionPublica {
  id: number
  nombre: string
}

export interface GrupoOpcionesPublico {
  id: number
  nombre: string
  obligatorio: boolean
  permite_multiple: boolean
  opciones: OpcionPublica[]
}

export interface PlatilloPersonalizable {
  id: number
  platillo: string
  precio: string
  opciones: GrupoOpcionesPublico[]
}

interface Props {
  platillo: PlatilloPersonalizable | null
  abierto: boolean
  onCerrar: () => void
  onAgregar: (seleccion: { opciones: number[]; nota?: string }) => void
}

export function ModalPersonalizar({ platillo, abierto, onCerrar, onAgregar }: Props) {
  const [seleccion, setSeleccion] = useState<Record<number, number[]>>({})
  const [nota, setNota] = useState('')
  const [errores, setErrores] = useState<Record<number, string>>({})

  useEffect(() => {
    if (!abierto || !platillo) return
    void Promise.resolve().then(() => {
      setSeleccion({})
      setNota('')
      setErrores({})
    })
  }, [abierto, platillo])

  if (!abierto || !platillo) return null

  const alternar = (grupo: GrupoOpcionesPublico, opcionId: number) => {
    setSeleccion((actual) => {
      const actualGrupo = actual[grupo.id] ?? []
      if (grupo.permite_multiple) {
        const existe = actualGrupo.includes(opcionId)
        return { ...actual, [grupo.id]: existe ? actualGrupo.filter((id) => id !== opcionId) : [...actualGrupo, opcionId] }
      }
      return { ...actual, [grupo.id]: [opcionId] }
    })
    setErrores((actual) => ({ ...actual, [grupo.id]: '' }))
  }

  const confirmar = () => {
    const siguientesErrores: Record<number, string> = {}
    for (const grupo of platillo.opciones) {
      if (grupo.obligatorio && (seleccion[grupo.id]?.length ?? 0) === 0) {
        siguientesErrores[grupo.id] = `Selecciona una opción en ${grupo.nombre}`
      }
    }
    if (Object.keys(siguientesErrores).length > 0) {
      setErrores(siguientesErrores)
      return
    }
    const opciones = platillo.opciones.flatMap((grupo) => seleccion[grupo.id] ?? [])
    const notaLimpia = nota.trim().slice(0, 200)
    onAgregar({ opciones, ...(notaLimpia ? { nota: notaLimpia } : {}) })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-label={`Personalizar ${platillo.platillo}`}>
      <Tarjeta className="max-h-[90vh] w-full max-w-xl overflow-y-auto p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-heading text-xl font-bold text-on-surface">Personalizar {platillo.platillo}</h2>
            <p className="text-sm text-on-surface-variant">Elige opciones y agrega una nota si lo necesitas.</p>
          </div>
          <Boton variante="secundario" onClick={onCerrar} aria-label="Cerrar personalización">Cerrar</Boton>
        </div>

        <div className="mt-4 flex flex-col gap-4">
          {platillo.opciones.map((grupo) => (
            <fieldset key={grupo.id} className="flex flex-col gap-2">
              <legend className="text-sm font-semibold text-on-surface">
                {grupo.nombre}{' '}
                <span className="font-normal text-on-surface-variant">
                  ({grupo.obligatorio ? 'obligatorio' : 'opcional'}, {grupo.permite_multiple ? 'varias opciones' : 'una opción'})
                </span>
              </legend>
              <div className="flex flex-col gap-2">
                {grupo.opciones.map((opcion) => {
                  const marcada = (seleccion[grupo.id] ?? []).includes(opcion.id)
                  return (
                    <label key={opcion.id} className="inline-flex min-h-11 items-center gap-3 rounded-lg border border-outline-variant px-3 py-2 text-sm text-on-surface">
                      <input
                        type={grupo.permite_multiple ? 'checkbox' : 'radio'}
                        name={`grupo-${grupo.id}`}
                        checked={marcada}
                        onChange={() => alternar(grupo, opcion.id)}
                        className="size-4"
                      />
                      <span>{opcion.nombre}</span>
                    </label>
                  )
                })}
              </div>
              {errores[grupo.id] && <p role="alert" className="text-sm text-error">{errores[grupo.id]}</p>}
            </fieldset>
          ))}

          <label className="flex flex-col gap-1 text-sm font-medium text-on-surface-variant">
            <span>Nota para cocina (opcional)</span>
            <textarea
              value={nota}
              maxLength={200}
              onChange={(e) => setNota(e.target.value.slice(0, 200))}
              rows={3}
              className="w-full rounded-lg border border-outline bg-surface-container-lowest px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder="Ej. Sin cebolla"
            />
            <span className="text-xs font-normal text-on-surface-variant">{nota.length}/200</span>
          </label>
        </div>

        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <Boton variante="secundario" onClick={onCerrar}>Cancelar</Boton>
          <Boton onClick={confirmar}>Agregar al carrito</Boton>
        </div>
      </Tarjeta>
    </div>
  )
}
