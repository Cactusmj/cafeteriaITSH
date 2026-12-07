import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LayoutGrid, RefreshCw, SearchX, ShoppingBasket, UtensilsCrossed } from 'lucide-react'
import { TarjetaPlatillo } from '../../components/menu/TarjetaPlatillo'
import { Boton } from '../../components/ui/Boton'
import { Campo } from '../../components/ui/Campo'
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina'
import { EstadoVacio } from '../../components/ui/EstadoVacio'
import { IconoCategoria } from '../../components/ui/iconos'
import { api, ErrorPeticion } from '../../lib/api'
import {
  agregarLinea,
  guardarCarrito,
  leerCarrito,
  totalCarrito,
  type LineaCarrito,
} from '../../lib/carrito'
import { ETIQUETA_CATEGORIA, type Categoria } from '../../lib/categorias'
import { useSesion } from '../../lib/useSesion'
import { ModalPersonalizar, type PlatilloPersonalizable } from '../../components/menu/ModalPersonalizar'

interface GrupoOpcionMenu {
  id: number
  nombre: string
  obligatorio: boolean
  permite_multiple: boolean
  opciones: { id: number; nombre: string }[]
}

interface PlatilloMenu {
  id: number
  platillo: string
  categoria: string | null
  descripcion: string | null
  imagen_url: string | null
  precio: string
  disponible: boolean
  especial: boolean
  opciones?: GrupoOpcionMenu[]
}

const claseChip = (activa: boolean): string =>
  `inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-medium transition-all ${
    activa
      ? 'bg-primary font-semibold text-on-primary shadow-sm'
      : 'border border-outline bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container'
  }`

/** Consulta del menú del día para alumnos y docentes. */
export function Menu() {
  const { token } = useSesion()
  const navegar = useNavigate()
  const [platillos, setPlatillos] = useState<PlatilloMenu[]>([])
  const [fecha, setFecha] = useState<string | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busqueda, setBusqueda] = useState('')
  const [categoria, setCategoria] = useState<string | null>(null)
  const [carrito, setCarrito] = useState<LineaCarrito[]>(() => leerCarrito())
  const [personalizando, setPersonalizando] = useState<PlatilloPersonalizable | null>(null)

  const cargar = useCallback(async () => {
    try {
      const datos = await api<{ fecha: string; platillos: PlatilloMenu[] }>('/api/menu', { token })
      setError(null)
      setPlatillos(datos.platillos)
      setFecha(datos.fecha)
    } catch (err) {
      setError(err instanceof ErrorPeticion ? err.mensaje : 'No se pudo cargar el menú')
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

  const actualizarCarrito = useCallback((lineas: LineaCarrito[]) => {
    setCarrito(lineas)
    guardarCarrito(lineas)
  }, [])

  const agregarAlCarrito = useCallback(
    (platillo: PlatilloMenu) => {
      if ((platillo.opciones?.length ?? 0) > 0) {
        setPersonalizando({
          id: platillo.id,
          platillo: platillo.platillo,
          precio: platillo.precio,
          opciones: platillo.opciones ?? [],
        })
        return
      }
      actualizarCarrito(agregarLinea(carrito, {
        menu_dia_id: platillo.id,
        platillo: platillo.platillo,
        precio: platillo.precio,
      }))
    },
    [carrito, actualizarCarrito],
  )

  const quitarDelCarrito = useCallback(
    (platillo: PlatilloMenu) => {
      const indice = [...carrito].reverse().findIndex((linea) => linea.menu_dia_id === platillo.id)
      if (indice === -1) return
      const real = carrito.length - 1 - indice
      const linea = carrito[real]
      if (linea.cantidad <= 1) {
        actualizarCarrito(carrito.filter((_, i) => i !== real))
        return
      }
      actualizarCarrito(carrito.map((item, i) => (i === real ? { ...item, cantidad: item.cantidad - 1 } : item)))
    },
    [carrito, actualizarCarrito],
  )

  const categoriasOrdenadas = useMemo(() => {
    const claves = new Set<string>()
    for (const platillo of platillos) {
      claves.add(platillo.categoria ?? 'sin categoria')
    }
    return [...claves].sort((a, b) => a.localeCompare(b, 'es'))
  }, [platillos])

  const textoBusqueda = busqueda.trim().toLowerCase()
  const filtrados = platillos.filter((platillo) => {
    if (categoria && (platillo.categoria ?? 'sin categoria') !== categoria) {
      return false
    }
    if (!textoBusqueda) {
      return true
    }
    return (
      platillo.platillo.toLowerCase().includes(textoBusqueda) ||
      (platillo.descripcion ?? '').toLowerCase().includes(textoBusqueda)
    )
  })

  const grupos = filtrados.reduce<Record<string, PlatilloMenu[]>>((acumulado, platillo) => {
    const clave = platillo.categoria ?? 'sin categoria'
    ;(acumulado[clave] ??= []).push(platillo)
    return acumulado
  }, {})

  const unidades = carrito.reduce((total, linea) => total + linea.cantidad, 0)

  const etiquetaCategoria = (clave: string): string =>
    clave in ETIQUETA_CATEGORIA ? ETIQUETA_CATEGORIA[clave as Categoria] : clave

  return (
    <section className="flex flex-col gap-4">
      <EncabezadoPagina
        icono={UtensilsCrossed}
        titulo="Menú del día"
        descripcion={fecha ? `Publicado para hoy · ${fecha}` : 'Sabores caseros de la cafetería'}
        accion={
          <Boton variante="secundario" onClick={() => void refrescar()} disabled={cargando}>
            <RefreshCw aria-hidden="true" className={`size-4 ${cargando ? 'animate-spin' : ''}`} />
            {cargando ? 'Actualizando…' : 'Actualizar'}
          </Boton>
        }
      />

      <Campo
        etiqueta="Buscar producto"
        placeholder="Buscar producto…"
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
      />

      {categoriasOrdenadas.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filtrar por categoría">
          <button
            type="button"
            aria-pressed={categoria === null}
            onClick={() => setCategoria(null)}
            className={claseChip(categoria === null)}
          >
            <LayoutGrid aria-hidden="true" className="size-4" />
            Todos
          </button>
          {categoriasOrdenadas.map((clave) => {
            return (
              <button
                key={clave}
                type="button"
                aria-pressed={categoria === clave}
                onClick={() => setCategoria(clave)}
                className={claseChip(categoria === clave)}
              >
                <IconoCategoria categoria={clave === 'sin categoria' ? null : clave} className="size-4" />
                {etiquetaCategoria(clave)}
              </button>
            )
          })}
        </div>
      )}

      {cargando ? (
        <p className="text-on-surface-variant">Cargando menú…</p>
      ) : error && platillos.length === 0 ? (
        <EstadoVacio titulo="No se pudo cargar el menú" descripcion={error} onReintentar={() => void refrescar()} />
      ) : platillos.length === 0 ? (
        <EstadoVacio titulo="Menú no disponible hoy" descripcion="No hay menú publicado por hoy. Vuelve más tarde." icono={UtensilsCrossed} />
      ) : filtrados.length === 0 ? (
        <EstadoVacio
          titulo={textoBusqueda ? `Sin resultados para ‘${busqueda.trim()}’` : 'Sin resultados en esta categoría'}
          descripcion="Prueba otra búsqueda o categoría."
          icono={SearchX}
        />
      ) : (
        Object.keys(grupos)
          .sort((a, b) => a.localeCompare(b, 'es'))
          .map((clave) => {
            return (
              <div key={clave} className="flex flex-col gap-3">
                <h2 className="flex items-center gap-2 font-heading text-lg font-bold text-on-surface">
                  <span aria-hidden="true" className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-xl bg-secondary-container text-on-secondary-container">
                    <IconoCategoria categoria={clave === 'sin categoria' ? null : clave} className="size-5" />
                  </span>
                  {etiquetaCategoria(clave)}
                  <span className="rounded-full bg-surface-container px-2.5 py-0.5 text-xs font-semibold text-on-surface-variant">
                    {grupos[clave].length}
                  </span>
                </h2>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {grupos[clave].map((platillo) => (
                    <TarjetaPlatillo
                      key={platillo.id}
                      platillo={platillo.platillo}
                      categoria={platillo.categoria}
                      descripcion={platillo.descripcion}
                      imagenUrl={platillo.imagen_url}
                      precio={platillo.precio}
                      disponible={platillo.disponible}
                      especial={platillo.especial}
                      cantidad={carrito.filter((linea) => linea.menu_dia_id === platillo.id).reduce((s, l) => s + l.cantidad, 0)}
                      tieneOpciones={(platillo.opciones?.length ?? 0) > 0}
                      onAgregar={() => agregarAlCarrito(platillo)}
                      onQuitar={(platillo.opciones?.length ?? 0) === 0 ? () => quitarDelCarrito(platillo) : undefined}
                    />
                  ))}
                </div>
              </div>
            )
          })
      )}

      {unidades > 0 && (
        <div className="sticky bottom-20 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/20 bg-surface-container-lowest px-4 py-3 shadow-lg md:bottom-4">
          <p className="flex items-center gap-2 text-sm text-on-surface">
            <span aria-hidden="true" className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-full bg-primary text-on-primary">
              <ShoppingBasket className="size-5" strokeWidth={2.2} />
            </span>
            <span>
              <span className="font-heading font-bold">{unidades}</span>{' '}
              {unidades === 1 ? 'producto' : 'productos'} ·{' '}
              <span className="font-heading font-bold text-primary">${totalCarrito(carrito)}</span>
            </span>
          </p>
          <Boton onClick={() => navegar('/confirmar-pedido')}>Ver pedido</Boton>
        </div>
      )}

      <ModalPersonalizar
        abierto={personalizando !== null}
        platillo={personalizando}
        onCerrar={() => setPersonalizando(null)}
        onAgregar={(seleccion) => {
          if (!personalizando) return
          actualizarCarrito(agregarLinea(carrito, {
            menu_dia_id: personalizando.id,
            platillo: personalizando.platillo,
            precio: personalizando.precio,
            opciones: seleccion.opciones,
            nota: seleccion.nota,
          }))
          setPersonalizando(null)
        }}
      />
    </section>
  )
}
