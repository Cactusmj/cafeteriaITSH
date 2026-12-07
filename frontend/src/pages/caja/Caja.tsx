import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BadgeCheck, Minus, PackageCheck, Plus, ReceiptText, ShoppingBasket, Wallet } from 'lucide-react'
import { BadgeEstado } from '../../components/pedidos/BadgeEstado'
import { Boton } from '../../components/ui/Boton'
import { Campo } from '../../components/ui/Campo'
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina'
import { EstadoVacio } from '../../components/ui/EstadoVacio'
import { Tarjeta } from '../../components/ui/Tarjeta'
import { api, ErrorPeticion, urlArchivo } from '../../lib/api'
import { useSesion } from '../../lib/useSesion'
import { ModalPersonalizar, type PlatilloPersonalizable } from '../../components/menu/ModalPersonalizar'
import { agregarLinea, claveLinea, type LineaCarrito } from '../../lib/carrito'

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
  imagen_url: string | null
  precio: string
  disponible: boolean
  especial: boolean
  opciones?: GrupoOpcionMenu[]
}

interface PedidoMostrador {
  id: number
  numero: string
  estado: string
  total: string
}

interface CobroMostrador {
  id: number
  numero: string
  estado: string
  total: string
  monto_recibido: string
  cambio: string
}

const clasePaso =
  'inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-outline bg-surface-container-lowest px-3 text-base font-semibold text-on-surface hover:bg-surface-container'

export function Caja() {
  const { token } = useSesion()
  const [platillos, setPlatillos] = useState<PlatilloMenu[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busqueda, setBusqueda] = useState('')
  const [lineas, setLineas] = useState<LineaCarrito[]>([])
  const [personalizando, setPersonalizando] = useState<PlatilloPersonalizable | null>(null)
  const [clienteNombre, setClienteNombre] = useState('')
  const [montoRecibido, setMontoRecibido] = useState('')
  const [clave, setClave] = useState(() => crypto.randomUUID())
  const [pedido, setPedido] = useState<PedidoMostrador | null>(null)
  const [cobro, setCobro] = useState<CobroMostrador | null>(null)
  const [cobrando, setCobrando] = useState(false)
  const [mensaje, setMensaje] = useState<string | null>(null)

  const cargar = useCallback(async () => {
    try {
      const datos = await api<{ fecha: string; platillos: PlatilloMenu[] }>('/api/menu', { token })
      setError(null)
      setPlatillos(datos.platillos)
    } catch (err) {
      setError(err instanceof ErrorPeticion ? err.mensaje : 'No se pudo cargar el menú')
    } finally {
      setCargando(false)
    }
  }, [token])

  useEffect(() => {
    void Promise.resolve().then(cargar)
  }, [cargar])

  function refrescar() {
    setCargando(true)
    void cargar()
  }

  const cambiarCantidad = useCallback((platillo: PlatilloMenu, delta: number) => {
    if ((platillo.opciones?.length ?? 0) > 0 && delta > 0) {
      setPersonalizando({ id: platillo.id, platillo: platillo.platillo, precio: platillo.precio, opciones: platillo.opciones ?? [] })
      return
    }
    const claveBase = claveLinea(platillo.id)
    setLineas((actual) => {
      const idx = actual.findIndex((l) => l.clave === claveBase)
      if (idx === -1) {
        if (delta <= 0) return actual
        return agregarLinea(actual, { menu_dia_id: platillo.id, platillo: platillo.platillo, precio: platillo.precio })
      }
      const linea = actual[idx]
      const cantidad = linea.cantidad + delta
      if (cantidad <= 0) return actual.filter((_, i) => i !== idx)
      return actual.map((l, i) => (i === idx ? { ...l, cantidad } : l))
    })
  }, [])

  const total = useMemo(
    () => lineas.reduce((acumulado, linea) => acumulado + Number(linea.precio) * linea.cantidad, 0),
    [lineas],
  )

  const textoBusqueda = busqueda.trim().toLowerCase()
  const disponibles = platillos.filter(
    (platillo) => platillo.disponible && (textoBusqueda === '' || platillo.platillo.toLowerCase().includes(textoBusqueda)),
  )

  const reiniciarVenta = useCallback(() => {
    setLineas([])
    setClienteNombre('')
    setMontoRecibido('')
    setClave(crypto.randomUUID())
    setPedido(null)
    setCobro(null)
    setMensaje(null)
  }, [])

  const cobrar = useCallback(async () => {
    if (lineas.length === 0 && !pedido) {
      setMensaje('Agrega al menos un platillo para cobrar')
      return
    }
    if (!montoRecibido) {
      setMensaje('Indica el monto recibido para cobrar')
      return
    }
    setCobrando(true)
    setMensaje(null)
    try {
      let pedidoActual = pedido
      if (!pedidoActual) {
        pedidoActual = await api<PedidoMostrador>('/api/pedidos/mostrador', {
          metodo: 'POST',
          token,
          cuerpo: {
            cliente_nombre: clienteNombre.trim() === '' ? undefined : clienteNombre.trim(),
            clave_idempotencia: clave,
            items: lineas.map((linea) => ({
              menu_dia_id: linea.menu_dia_id,
              cantidad: linea.cantidad,
              opciones: linea.opciones,
              ...(linea.nota ? { nota: linea.nota } : {}),
            })),
          },
        })
        setPedido(pedidoActual)
      }
      const resultado = await api<CobroMostrador>(`/api/pedidos/${pedidoActual.id}/cobro`, {
        metodo: 'POST',
        token,
        cuerpo: { monto_recibido: montoRecibido },
      })
      setCobro(resultado)
    } catch (err) {
      setMensaje(err instanceof ErrorPeticion ? err.mensaje : 'No se pudo completar el cobro')
    } finally {
      setCobrando(false)
    }
  }, [lineas, pedido, montoRecibido, token, clienteNombre, clave])

  return (
    <section className="flex flex-col gap-4">
      <EncabezadoPagina icono={ReceiptText} titulo="Caja" descripcion="Registra pedidos de mostrador y cobra en un solo paso" />

      <div className="grid gap-3 sm:grid-cols-2">
        <Tarjeta className="group p-4">
          <p className="flex items-center gap-2 font-heading text-base font-bold text-on-surface">
            <span aria-hidden="true" className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl bg-primary-container text-on-primary-container">
              <ShoppingBasket className="size-5" strokeWidth={2.2} />
            </span>
            Capturar pedido
          </p>
          <p className="mt-1 text-sm text-on-surface-variant">Catálogo del menú de hoy con cantidades.</p>
          <a href="#catalogo" className="mt-3 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary underline">
            Ir al catálogo
            <ArrowRight aria-hidden="true" className="size-4" />
          </a>
        </Tarjeta>
        <Tarjeta className="group p-4">
          <p className="flex items-center gap-2 font-heading text-base font-bold text-on-surface">
            <span aria-hidden="true" className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl bg-secondary-container text-on-secondary-container">
              <PackageCheck className="size-5" strokeWidth={2.2} />
            </span>
            Entregas
          </p>
          <p className="mt-1 text-sm text-on-surface-variant">Pedidos listos por entregar.</p>
          <Link to="/caja/entregas" className="mt-3 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary underline">
            Ver entregas
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </Tarjeta>
      </div>

      {error && <EstadoVacio titulo="No se pudo cargar el menú" descripcion={error} onReintentar={refrescar} />}
      {mensaje && <p role="alert" className="rounded-lg bg-error-container px-3 py-2 text-sm text-on-error-container">{mensaje}</p>}

      {cobro ? (
        <Tarjeta className="border-primary/30 p-4 ring-1 ring-primary/20">
          <p className="flex items-center gap-2 text-sm font-semibold text-primary"><BadgeCheck aria-hidden="true" className="size-5" />Cobro confirmado: folio {cobro.numero}</p>
          <p className="mt-1 font-mono text-xl font-bold text-on-surface">{cobro.numero}</p>
          <div className="mt-2"><BadgeEstado estado={cobro.estado} /></div>
          <dl className="mt-3 grid gap-1 text-sm text-on-surface">
            <div className="flex justify-between gap-3"><dt>Total</dt><dd className="font-medium">${cobro.total}</dd></div>
            <div className="flex justify-between gap-3"><dt>Recibido</dt><dd className="font-medium">${cobro.monto_recibido}</dd></div>
            <div className="flex justify-between gap-3"><dt>Cambio</dt><dd className="font-heading font-bold">${cobro.cambio}</dd></div>
          </dl>
          <Boton onClick={reiniciarVenta} className="mt-4"><Plus aria-hidden="true" className="size-4" strokeWidth={2.4} />Nuevo pedido</Boton>
        </Tarjeta>
      ) : (
        <>
          <div id="catalogo" className="flex flex-col gap-3">
            <h2 className="flex items-center gap-2 font-heading text-lg font-bold text-on-surface"><ShoppingBasket aria-hidden="true" className="size-5 text-primary" />Nuevo pedido</h2>
            <Campo etiqueta="Buscar producto" placeholder="Buscar producto…" value={busqueda} onChange={(evento) => setBusqueda(evento.target.value)} />
            {cargando ? (
              <p className="text-on-surface-variant">Cargando menú…</p>
            ) : disponibles.length === 0 ? (
              <EstadoVacio titulo={textoBusqueda ? `Sin resultados para ‘${busqueda.trim()}’` : 'Sin platillos disponibles'} descripcion="No hay platillos disponibles en el menú de hoy." />
            ) : (
              <ul className="flex flex-col gap-2">
                {disponibles.map((platillo) => {
                  const cantidad = lineas.filter((l) => l.menu_dia_id === platillo.id).reduce((s, l) => s + l.cantidad, 0)
                  const tieneOpciones = (platillo.opciones?.length ?? 0) > 0
                  const imagen = urlArchivo(platillo.imagen_url)
                  return (
                    <li key={platillo.id} className="flex min-h-14 items-center justify-between gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2">
                      <div className="flex items-center gap-3">
                        {imagen && (
                          <img
                            src={imagen}
                            alt={`Imagen de ${platillo.platillo}`}
                            loading="lazy"
                            className="size-12 shrink-0 rounded-lg object-cover"
                          />
                        )}
                        <div>
                          <p className="text-sm font-medium text-on-surface">{platillo.platillo}</p>
                          <p className="font-heading text-sm font-bold text-on-surface">${platillo.precio} c/u</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {!tieneOpciones && (
                          <button type="button" onClick={() => cambiarCantidad(platillo, -1)} aria-label={`Quitar una porción de ${platillo.platillo}`} className={clasePaso}>
                            <Minus aria-hidden="true" className="size-4" strokeWidth={2.4} />
                          </button>
                        )}
                        <span className="min-w-6 text-center font-heading text-base font-bold text-on-surface">{cantidad}</span>
                        <button type="button" onClick={() => cambiarCantidad(platillo, 1)} aria-label={`${tieneOpciones ? 'Personalizar' : 'Agregar'} ${platillo.platillo}`} className={clasePaso}>
                          <Plus aria-hidden="true" className="size-4" strokeWidth={2.4} />
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          <Tarjeta className="p-4">
            <h2 className="flex items-center gap-2 font-heading text-lg font-bold text-on-surface"><Wallet aria-hidden="true" className="size-5 text-primary" />Cobro</h2>
            <p className="mt-1 text-xs text-on-surface-variant">El pedido se registra y cobra en un solo paso.</p>
            {lineas.length > 0 && (
              <ul className="mt-3 flex flex-col gap-2 text-sm">
                {lineas.map((linea) => (
                  <li key={linea.clave} className="border-b border-outline-variant pb-2">
                    <div className="flex justify-between gap-2"><span>{linea.cantidad} × {linea.platillo}</span><span>${(Number(linea.precio) * linea.cantidad).toFixed(2)}</span></div>
                    {linea.opciones.length > 0 && <p className="text-xs text-on-surface-variant">Opciones: {linea.opciones.join(', ')}</p>}
                    {linea.nota && <p className="text-xs text-on-surface-variant">Nota: {linea.nota}</p>}
                    <button type="button" className="mt-1 min-h-11 text-xs font-medium text-error underline" onClick={() => setLineas((actual) => actual.filter((l) => l.clave !== linea.clave))}>Quitar línea</button>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-3 flex flex-col gap-3">
              <Campo etiqueta="Nombre del cliente (opcional)" id="cliente" value={clienteNombre} onChange={(evento) => setClienteNombre(evento.target.value)} maxLength={100} placeholder="Para identificar la entrega" />
              <Campo etiqueta="Monto recibido" id="monto" value={montoRecibido} onChange={(evento) => setMontoRecibido(evento.target.value)} inputMode="decimal" placeholder="0.00" />
              <p className="text-right font-heading text-2xl font-extrabold text-primary">Total: ${total.toFixed(2)}</p>
              <Boton onClick={() => void cobrar()} disabled={cobrando} className="min-h-12 w-full text-base">
                <Wallet aria-hidden="true" className="size-5" />
                {cobrando ? 'Cobrando…' : pedido ? 'Reintentar cobro' : 'Registrar y cobrar'}
              </Boton>
            </div>
          </Tarjeta>
        </>
      )}

      <ModalPersonalizar
        abierto={personalizando !== null}
        platillo={personalizando}
        onCerrar={() => setPersonalizando(null)}
        onAgregar={(seleccion) => {
          if (!personalizando) return
          setLineas((actual) => agregarLinea(actual, {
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
