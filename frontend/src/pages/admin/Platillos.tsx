import { Fragment, useCallback, useEffect, useState, type FormEvent } from 'react'
import { CircleAlert, ImagePlus, Pencil, Plus, Power, SlidersHorizontal, Trash2, UtensilsCrossed } from 'lucide-react'
import { Boton } from '../../components/ui/Boton'
import { EditorOpciones } from '../../components/platillos/EditorOpciones'
import { Campo } from '../../components/ui/Campo'
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina'
import { EstadoVacio } from '../../components/ui/EstadoVacio'
import { Tarjeta } from '../../components/ui/Tarjeta'
import { api, ErrorPeticion, urlArchivo } from '../../lib/api'
import { IconoCategoria } from '../../components/ui/iconos'
import { useSesion } from '../../lib/useSesion'
import { CATEGORIAS, ETIQUETA_CATEGORIA, normalizarCategoria, type Categoria } from '../../lib/categorias'
import { validarImagen } from '../../lib/imagenes'

interface Platillo {
  id: number
  nombre: string
  categoria: string | null
  descripcion: string | null
  imagen_url: string | null
  activo: boolean
}

/** Catálogo de platillos para el administrador. */
export function Platillos() {
  const { token } = useSesion()
  const [platillos, setPlatillos] = useState<Platillo[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [nombre, setNombre] = useState('')
  const [categoria, setCategoria] = useState<Categoria>('comidas')
  const [descripcion, setDescripcion] = useState('')
  const [creando, setCreando] = useState(false)

  const [editando, setEditando] = useState<Platillo | null>(null)
  const [nombreEdicion, setNombreEdicion] = useState('')
  const [categoriaEdicion, setCategoriaEdicion] = useState<Categoria>('comidas')
  const [descripcionEdicion, setDescripcionEdicion] = useState('')
  const [opcionesPlatillo, setOpcionesPlatillo] = useState<Platillo | null>(null)
  const [subiendoImagen, setSubiendoImagen] = useState<number | null>(null)
  const [errorImagen, setErrorImagen] = useState<{ id: number; mensaje: string } | null>(null)

  const cargar = useCallback(async () => {
    try {
      const datos = await api<{ platillos: Platillo[] }>('/api/admin/platillos', { token })
      setError(null)
      setPlatillos(datos.platillos)
    } catch (err) {
      setError(err instanceof ErrorPeticion ? err.mensaje : 'No se pudo cargar el catálogo')
    } finally {
      setCargando(false)
    }
  }, [token])

  const refrescar = useCallback(() => {
    setCargando(true)
    return cargar()
  }, [cargar])

  useEffect(() => {
    void Promise.resolve().then(cargar)
  }, [cargar])

  async function crear(evento: FormEvent) {
    evento.preventDefault()
    setError(null)
    setCreando(true)
    try {
      await api('/api/admin/platillos', {
        metodo: 'POST',
        token,
        cuerpo: { nombre, categoria, descripcion: descripcion || undefined },
      })
      setNombre('')
      setDescripcion('')
      setCategoria('comidas')
      await refrescar()
    } catch (err) {
      setError(err instanceof ErrorPeticion ? err.mensaje : 'No se pudo crear el platillo')
    } finally {
      setCreando(false)
    }
  }

  function prepararEdicion(platillo: Platillo) {
    setEditando(platillo)
    setNombreEdicion(platillo.nombre)
    setCategoriaEdicion(normalizarCategoria(platillo.categoria))
    setDescripcionEdicion(platillo.descripcion ?? '')
  }

  async function guardarEdicion(evento: FormEvent) {
    evento.preventDefault()
    if (!editando) return
    setError(null)
    try {
      await api(`/api/admin/platillos/${editando.id}`, {
        metodo: 'PUT',
        token,
        cuerpo: {
          nombre: nombreEdicion,
          categoria: categoriaEdicion,
          descripcion: descripcionEdicion || undefined,
        },
      })
      setEditando(null)
      await refrescar()
    } catch (err) {
      setError(err instanceof ErrorPeticion ? err.mensaje : 'No se pudo guardar el platillo')
    }
  }

  async function cambiarEstado(platillo: Platillo) {
    setError(null)
    try {
      await api(`/api/admin/platillos/${platillo.id}/estado`, {
        metodo: 'PATCH',
        token,
        cuerpo: { activo: !platillo.activo },
      })
      await refrescar()
    } catch (err) {
      setError(err instanceof ErrorPeticion ? err.mensaje : 'No se pudo actualizar el estado')
    }
  }

  async function subirImagen(platillo: Platillo, archivo: File | undefined) {
    if (!archivo) return
    const mensaje = validarImagen(archivo)
    if (mensaje) {
      setErrorImagen({ id: platillo.id, mensaje })
      return
    }

    setError(null)
    setErrorImagen(null)
    setSubiendoImagen(platillo.id)
    try {
      const datos = new FormData()
      datos.append('imagen', archivo)
      await api(`/api/admin/platillos/${platillo.id}/imagen`, {
        metodo: 'POST',
        token,
        cuerpo: datos,
      })
      await refrescar()
    } catch (err) {
      setErrorImagen({
        id: platillo.id,
        mensaje: err instanceof ErrorPeticion ? err.mensaje : 'No se pudo subir la imagen',
      })
    } finally {
      setSubiendoImagen(null)
    }
  }

  async function quitarImagen(platillo: Platillo) {
    setError(null)
    setErrorImagen(null)
    try {
      await api(`/api/admin/platillos/${platillo.id}/imagen`, { metodo: 'DELETE', token })
      await refrescar()
    } catch (err) {
      setErrorImagen({
        id: platillo.id,
        mensaje: err instanceof ErrorPeticion ? err.mensaje : 'No se pudo quitar la imagen',
      })
    }
  }

  return (
    <section className="flex flex-col gap-6">
      <EncabezadoPagina
        icono={UtensilsCrossed}
        titulo="Platillos"
        descripcion="Catálogo de la cafetería: crea, edita y activa platillos"
      />

      {error && (
        <p role="alert" className="rounded-lg bg-error-container px-3 py-2 text-sm text-on-error-container">
          {error}
        </p>
      )}

      <Tarjeta className="p-4">
        <form onSubmit={crear} className="grid gap-3 sm:grid-cols-2">
          <h2 className="flex items-center gap-2 font-heading text-lg font-bold text-on-surface sm:col-span-2">
            <Plus aria-hidden="true" className="size-5 text-primary" />
            Nuevo platillo
          </h2>
          <Campo etiqueta="Nombre" type="text" required maxLength={100} value={nombre} onChange={(e) => setNombre(e.target.value)} />
          <label className="flex flex-col gap-1 text-sm font-medium text-on-surface-variant">
            <span>Categoría</span>
            <select
              value={categoria}
              onChange={(e) => setCategoria(e.target.value as Categoria)}
              className="min-h-11 w-full rounded-lg border border-outline bg-surface-container-lowest px-3 py-2 text-base text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
            >
              {CATEGORIAS.map((opcion) => (
                <option key={opcion} value={opcion}>
                  {ETIQUETA_CATEGORIA[opcion]}
                </option>
              ))}
            </select>
          </label>
          <div className="sm:col-span-2">
            <Campo etiqueta="Descripción (opcional)" type="text" maxLength={500} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <Boton type="submit" disabled={creando}>
              <Plus aria-hidden="true" className="size-4" strokeWidth={2.4} />
              {creando ? 'Creando…' : 'Crear platillo'}
            </Boton>
          </div>
        </form>
      </Tarjeta>

      {editando && (
        <Tarjeta className="border-primary p-4">
          <form onSubmit={guardarEdicion} className="grid gap-3 sm:grid-cols-2">
            <h2 className="font-heading text-lg font-bold text-on-surface sm:col-span-2">
              Editando: {editando.nombre}
            </h2>
            <Campo etiqueta="Nombre" type="text" required maxLength={100} value={nombreEdicion} onChange={(e) => setNombreEdicion(e.target.value)} />
            <label className="flex flex-col gap-1 text-sm font-medium text-on-surface-variant">
              <span>Categoría</span>
              <select
                value={categoriaEdicion}
                onChange={(e) => setCategoriaEdicion(e.target.value as Categoria)}
                className="min-h-11 w-full rounded-lg border border-outline bg-surface-container-lowest px-3 py-2 text-base text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
              >
                {CATEGORIAS.map((opcion) => (
                  <option key={opcion} value={opcion}>
                    {ETIQUETA_CATEGORIA[opcion]}
                  </option>
                ))}
              </select>
            </label>
            <div className="sm:col-span-2">
              <Campo etiqueta="Descripción (opcional)" type="text" maxLength={500} value={descripcionEdicion} onChange={(e) => setDescripcionEdicion(e.target.value)} />
            </div>
            <div className="flex gap-2 sm:col-span-2">
              <Boton type="submit">Guardar cambios</Boton>
              <Boton type="button" variante="secundario" onClick={() => setEditando(null)}>
                Cancelar
              </Boton>
            </div>
          </form>
        </Tarjeta>
      )}

      {opcionesPlatillo && (
        <EditorOpciones
          platilloId={opcionesPlatillo.id}
          platilloNombre={opcionesPlatillo.nombre}
          token={token}
          onCerrar={() => { setOpcionesPlatillo(null); void refrescar() }}
        />
      )}

      {cargando ? (
        <p className="text-on-surface-variant">Cargando platillos…</p>
      ) : platillos.length === 0 ? (
        <EstadoVacio
          titulo="El catálogo está vacío"
          descripcion="Crea el primer platillo con el formulario."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-outline-variant bg-surface-container-lowest">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-surface-container text-on-surface-variant">
              <tr>
                <th className="px-4 py-3 font-medium">Nombre</th>
                <th className="px-4 py-3 font-medium">Categoría</th>
                <th className="px-4 py-3 font-medium">Descripción</th>
                <th className="px-4 py-3 font-medium">Estado</th>
                <th className="px-4 py-3 font-medium">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {platillos.map((platillo) => {
                const imagen = urlArchivo(platillo.imagen_url)
                const errorDeImagen = errorImagen?.id === platillo.id ? errorImagen.mensaje : null
                return (
                <Fragment key={platillo.id}>
                <tr className="border-t border-outline-variant">
                  <td className="px-4 py-4 font-medium text-on-surface">
                    <div className="flex items-center gap-3">
                      {imagen ? (
                        <img
                          src={imagen}
                          alt={`Imagen de ${platillo.nombre}`}
                          loading="lazy"
                          className="size-12 shrink-0 rounded-lg object-cover"
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="inline-flex size-12 shrink-0 items-center justify-center rounded-lg bg-secondary-container text-on-secondary-container"
                        >
                          <IconoCategoria categoria={platillo.categoria} />
                        </span>
                      )}
                      <span>{platillo.nombre}</span>
                    </div>
                  </td>
                  <td className="px-4 py-4 text-on-surface">
                    {platillo.categoria && platillo.categoria in ETIQUETA_CATEGORIA
                      ? ETIQUETA_CATEGORIA[platillo.categoria as Categoria]
                      : platillo.categoria ?? '—'}
                  </td>
                  <td className="max-w-xs truncate px-4 py-4 text-on-surface-variant">
                    {platillo.descripcion ?? '—'}
                  </td>
                  <td className="px-4 py-4">
                    {platillo.activo ? (
                      <span className="font-medium text-primary">Activo</span>
                    ) : (
                      <span className="text-on-surface-variant">Inactivo</span>
                    )}
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex flex-wrap gap-2">
                      <Boton variante="secundario" onClick={() => prepararEdicion(platillo)}>
                        <Pencil aria-hidden="true" className="size-4" />
                        Editar
                      </Boton>
                      <Boton variante="secundario" onClick={() => setOpcionesPlatillo(platillo)}>
                        <SlidersHorizontal aria-hidden="true" className="size-4" />
                        Opciones
                      </Boton>
                      <label className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-outline bg-surface-container-lowest px-3 text-sm font-medium text-on-surface hover:bg-surface-container">
                        <ImagePlus aria-hidden="true" className="size-4" />
                        {subiendoImagen === platillo.id ? 'Subiendo…' : imagen ? 'Cambiar imagen' : 'Imagen'}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="sr-only"
                          disabled={subiendoImagen === platillo.id}
                          onChange={(e) => {
                            const archivo = e.target.files?.[0]
                            e.target.value = ''
                            void subirImagen(platillo, archivo)
                          }}
                        />
                      </label>
                      {imagen && (
                        <Boton variante="secundario" onClick={() => void quitarImagen(platillo)}>
                          <Trash2 aria-hidden="true" className="size-4" />
                          Quitar imagen
                        </Boton>
                      )}
                      <Boton
                        variante="secundario"
                        onClick={() => void cambiarEstado(platillo)}
                      >
                        <Power aria-hidden="true" className="size-4" />
                        {platillo.activo ? 'Desactivar' : 'Activar'}
                      </Boton>
                    </div>
                  </td>
                </tr>
                {errorDeImagen && (
                  <tr>
                    <td colSpan={5} className="border-t border-outline-variant px-4 py-3">
                      <p
                        role="alert"
                        aria-live="assertive"
                        className="flex items-start gap-2 rounded-lg bg-error-container px-3 py-2 text-sm font-medium text-on-error-container"
                      >
                        <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                        <span>{errorDeImagen}</span>
                      </p>
                    </td>
                  </tr>
                )}
                </Fragment>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
