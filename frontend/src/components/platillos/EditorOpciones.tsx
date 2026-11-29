import { useCallback, useEffect, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Boton } from '../ui/Boton'
import { Campo } from '../ui/Campo'
import { Tarjeta } from '../ui/Tarjeta'
import { api, ErrorPeticion } from '../../lib/api'

interface Opcion { nombre: string; orden: number; activo: boolean }
interface Grupo { nombre: string; obligatorio: boolean; permite_multiple: boolean; orden: number; activo: boolean; opciones: Opcion[] }

interface Props {
  platilloId: number
  platilloNombre: string
  token: string | null
  onCerrar: () => void
}

function grupoVacio(orden: number): Grupo {
  return { nombre: '', obligatorio: false, permite_multiple: false, orden, activo: true, opciones: [{ nombre: '', orden: 0, activo: true }] }
}

export function EditorOpciones({ platilloId, platilloNombre, token, onCerrar }: Props) {
  const [grupos, setGrupos] = useState<Grupo[]>([])
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const cargar = useCallback(async () => {
    try {
      const datos = await api<{ grupos: Array<Grupo & { opciones: Array<Opcion & { precio_extra?: string }> }> }>(`/api/admin/platillos/${platilloId}/opciones`, { token })
      setGrupos(datos.grupos.map((g, gi) => ({ nombre: g.nombre, obligatorio: g.obligatorio, permite_multiple: g.permite_multiple, orden: gi, activo: g.activo, opciones: g.opciones.map((o, oi) => ({ nombre: o.nombre, orden: oi, activo: o.activo })) })))
      setError(null)
    } catch (err) {
      setError(err instanceof ErrorPeticion ? err.mensaje : 'No se pudieron cargar las opciones')
    } finally {
      setCargando(false)
    }
  }, [platilloId, token])

  useEffect(() => { void Promise.resolve().then(cargar) }, [cargar])

  function actualizarGrupo(indice: number, cambio: Partial<Grupo>) {
    setGrupos((actual) => actual.map((g, i) => (i === indice ? { ...g, ...cambio } : g)))
  }
  function actualizarOpcion(gi: number, oi: number, cambio: Partial<Opcion>) {
    setGrupos((actual) => actual.map((g, i) => i !== gi ? g : { ...g, opciones: g.opciones.map((o, j) => j === oi ? { ...o, ...cambio } : o) }))
  }

  async function guardar() {
    setGuardando(true)
    setError(null)
    try {
      for (const grupo of grupos) {
        if (grupo.activo && !grupo.opciones.some((o) => o.activo)) throw new Error(`El grupo "${grupo.nombre || 'sin nombre'}" debe tener una opción activa`)
      }
      const cuerpo = {
        grupos: grupos.map((g, gi) => ({
          nombre: g.nombre.trim(),
          obligatorio: g.obligatorio,
          permite_multiple: g.permite_multiple,
          orden: gi,
          activo: g.activo,
          opciones: g.opciones.map((o, oi) => ({ nombre: o.nombre.trim(), orden: oi, activo: o.activo })),
        })),
      }
      await api(`/api/admin/platillos/${platilloId}/opciones`, { metodo: 'PUT', token, cuerpo })
      onCerrar()
    } catch (err) {
      setError(err instanceof ErrorPeticion || err instanceof Error ? err.message : 'No se pudieron guardar las opciones')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Tarjeta className="border-primary p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-lg font-bold text-on-surface">Opciones: {platilloNombre}</h2>
        <Boton variante="secundario" onClick={onCerrar}>Cerrar</Boton>
      </div>
      {error && <p role="alert" className="mt-2 rounded-lg bg-error-container px-3 py-2 text-sm text-on-error-container">{error}</p>}
      {cargando ? <p className="mt-3 text-on-surface-variant">Cargando opciones…</p> : (
        <div className="mt-3 flex flex-col gap-4">
          {grupos.map((grupo, gi) => (
            <div key={gi} className="rounded-lg border border-outline-variant p-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Campo etiqueta="Nombre del grupo" value={grupo.nombre} onChange={(e) => actualizarGrupo(gi, { nombre: e.target.value })} maxLength={80} />
                <div className="flex flex-wrap items-end gap-3">
                  <label className="inline-flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={grupo.obligatorio} onChange={(e) => actualizarGrupo(gi, { obligatorio: e.target.checked })} />Obligatorio</label>
                  <label className="inline-flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={grupo.permite_multiple} onChange={(e) => actualizarGrupo(gi, { permite_multiple: e.target.checked })} />Selección múltiple</label>
                  <label className="inline-flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={grupo.activo} onChange={(e) => actualizarGrupo(gi, { activo: e.target.checked })} />Activo</label>
                </div>
              </div>
              <div className="mt-3 flex flex-col gap-2">
                {grupo.opciones.map((opcion, oi) => (
                  <div key={oi} className="flex flex-wrap items-end gap-2">
                    <div className="min-w-48 flex-1"><Campo etiqueta={`Opción ${oi + 1}`} value={opcion.nombre} onChange={(e) => actualizarOpcion(gi, oi, { nombre: e.target.value })} maxLength={80} /></div>
                    <label className="inline-flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={opcion.activo} onChange={(e) => actualizarOpcion(gi, oi, { activo: e.target.checked })} />Activa</label>
                    <Boton variante="secundario" onClick={() => actualizarGrupo(gi, { opciones: grupo.opciones.filter((_, j) => j !== oi) })} aria-label={`Eliminar opción ${oi + 1}`}><Trash2 aria-hidden="true" className="size-4" /></Boton>
                  </div>
                ))}
                <div><Boton variante="secundario" onClick={() => actualizarGrupo(gi, { opciones: [...grupo.opciones, { nombre: '', orden: grupo.opciones.length, activo: true }] })}><Plus aria-hidden="true" className="size-4" />Agregar opción</Boton></div>
              </div>
              <div className="mt-3"><Boton variante="secundario" onClick={() => setGrupos((actual) => actual.filter((_, i) => i !== gi))}><Trash2 aria-hidden="true" className="size-4" />Eliminar grupo</Boton></div>
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            <Boton variante="secundario" onClick={() => setGrupos((actual) => [...actual, grupoVacio(actual.length)])}><Plus aria-hidden="true" className="size-4" />Agregar grupo</Boton>
            <Boton onClick={() => void guardar()} disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar opciones'}</Boton>
          </div>
        </div>
      )}
    </Tarjeta>
  )
}
