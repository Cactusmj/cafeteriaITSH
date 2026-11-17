import { useCallback, useEffect, useState } from 'react'
import { Eye, ReceiptText, RefreshCw, X } from 'lucide-react'
import { BadgeEstado } from '../../components/pedidos/BadgeEstado'
import { Boton } from '../../components/ui/Boton'
import { Campo } from '../../components/ui/Campo'
import { EncabezadoPagina } from '../../components/ui/EncabezadoPagina'
import { EstadoVacio } from '../../components/ui/EstadoVacio'
import { Tarjeta } from '../../components/ui/Tarjeta'
import { api, ErrorPeticion } from '../../lib/api'
import { useSesion } from '../../lib/useSesion'

type Preset = 'hoy' | '7dias' | '30dias' | 'personalizado'

interface ResumenVentas {
  ingresos: string
  numero_ventas: number
  ticket_promedio: string
  desglose_tipo: { anticipado: number; mostrador: number }
  desglose_metodo_pago: { online: number; efectivo: number }
  evolucion_diaria: Array<{ fecha: string; ingresos: string }>
  platillos_mas_vendidos: Array<{ platillo: string; cantidad: number; ingresos: string }>
}

interface Venta {
  id: number
  folio: string
  fecha: string
  cliente: { id: number; nombre: string; correo: string } | null
  tipo: string
  estado: string
  metodo_pago: string
  total: string
}

interface Paginacion {
  pagina: number
  tamano: number
  total: number
  total_paginas: number
}

interface HistorialVentas {
  ventas: Venta[]
  paginacion: Paginacion
}

interface LineaDetalle {
  menu_dia_id: number
  platillo: string
  cantidad: number
  precio_unitario: string
  subtotal: string
}

interface DetallePedido {
  id: number
  numero: string
  estado: string
  total: string
  fecha_recoleccion: string | null
  detalle: LineaDetalle[]
  pago: {
    metodo: string
    monto: string
    referencia: string | null
    fecha: string
  } | null
}

const TAMANO_PAGINA = 20
const ESTADOS = [
  'Pendiente',
  'Pagado',
  'En preparación',
  'Listo',
  'Entregado',
  'Cancelado',
]
const PRESETS: Array<{ valor: Preset; etiqueta: string }> = [
  { valor: 'hoy', etiqueta: 'Hoy' },
  { valor: '7dias', etiqueta: '7 días' },
  { valor: '30dias', etiqueta: '30 días' },
  { valor: 'personalizado', etiqueta: 'Personalizado' },
]
const ETIQUETA_TIPO: Record<string, string> = {
  anticipado: 'Anticipado',
  mostrador: 'Mostrador',
}
const ETIQUETA_METODO: Record<string, string> = {
  online: 'En línea',
  efectivo: 'Efectivo',
}

function dosDigitos(valor: number): string {
  return String(valor).padStart(2, '0')
}

function aISO(fecha: Date): string {
  return `${fecha.getFullYear()}-${dosDigitos(fecha.getMonth() + 1)}-${dosDigitos(fecha.getDate())}`
}

function sumarDias(fechaISO: string, dias: number): string {
  const [anio, mes, dia] = fechaISO.split('-').map(Number) as [number, number, number]
  return aISO(new Date(anio, mes - 1, dia + dias))
}

function construirParametros(
  desde: string,
  hasta: string,
  tipo: string,
  estado: string,
): URLSearchParams {
  const parametros = new URLSearchParams({ desde, hasta })
  if (tipo) {
    parametros.set('tipo', tipo)
  }
  if (estado) {
    parametros.set('estado', estado)
  }
  return parametros
}

/** Gráfica de línea con la evolución diaria de ingresos. */
function GraficaEvolucion({ datos }: { datos: Array<{ fecha: string; ingresos: string }> }) {
  if (datos.length === 0) {
    return <p className="text-sm text-on-surface-variant">Sin ventas en el periodo.</p>
  }

  const valores = datos.map((dia) => Number(dia.ingresos))
  const maximo = Math.max(...valores, 1)
  const puntos = datos
    .map((dia, indice) => {
      const x = datos.length === 1 ? 50 : (indice / (datos.length - 1)) * 100
      const y = 95 - (Number(dia.ingresos) / maximo) * 85
      return `${x},${y}`
    })
    .join(' ')

  return (
    <div className="flex flex-col gap-2">
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        role="img"
        aria-label="Evolución diaria de ingresos"
        className="h-40 w-full text-primary"
      >
        <line x1="0" y1="95" x2="100" y2="95" stroke="currentColor" strokeWidth="0.5" opacity="0.3" />
        {datos.length === 1 ? (
          <circle cx="50" cy="52.5" r="2" fill="currentColor" />
        ) : (
          <polyline
            points={puntos}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>
      <div className="flex justify-between text-xs text-on-surface-variant">
        <span>{datos[0]?.fecha}</span>
        <span>{datos[datos.length - 1]?.fecha}</span>
      </div>
    </div>
  )
}

/** Ranking horizontal de los platillos más vendidos. */
function RankingPlatillos({
  platillos,
}: {
  platillos: Array<{ platillo: string; cantidad: number; ingresos: string }>
}) {
  if (platillos.length === 0) {
    return <p className="text-sm text-on-surface-variant">Sin platillos vendidos en el periodo.</p>
  }

  const maximo = Math.max(...platillos.map((platillo) => platillo.cantidad), 1)

  return (
    <ul className="flex flex-col gap-3">
      {platillos.map((platillo) => (
        <li key={platillo.platillo}>
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="font-medium text-on-surface">{platillo.platillo}</span>
            <span className="text-on-surface-variant">
              {platillo.cantidad} vendidos · ${platillo.ingresos}
            </span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-container">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${Math.max(4, (platillo.cantidad / maximo) * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}

/** Historial de ventas y métricas del administrador. */
export function Ventas() {
  const { token } = useSesion()
  const hoy = aISO(new Date())
  const [preset, setPreset] = useState<Preset>('7dias')
  const [desde, setDesde] = useState(() => sumarDias(hoy, -6))
  const [hasta, setHasta] = useState(hoy)
  const [tipo, setTipo] = useState('')
  const [estado, setEstado] = useState('')
  const [pagina, setPagina] = useState(1)

  const [resumen, setResumen] = useState<ResumenVentas | null>(null)
  const [ventas, setVentas] = useState<Venta[]>([])
  const [paginacion, setPaginacion] = useState<Paginacion>({
    pagina: 1,
    tamano: TAMANO_PAGINA,
    total: 0,
    total_paginas: 0,
  })
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [detalle, setDetalle] = useState<DetallePedido | null>(null)
  const [cargandoDetalle, setCargandoDetalle] = useState(false)

  const cargar = useCallback(async () => {
    setCargando(true)
    const parametros = construirParametros(desde, hasta, tipo, estado)
    const parametrosHistorial = new URLSearchParams(parametros)
    parametrosHistorial.set('pagina', String(pagina))
    parametrosHistorial.set('tamano', String(TAMANO_PAGINA))

    try {
      const [datosResumen, datosHistorial] = await Promise.all([
        api<ResumenVentas>(`/api/admin/ventas/resumen?${parametros.toString()}`, { token }),
        api<HistorialVentas>(`/api/admin/ventas?${parametrosHistorial.toString()}`, { token }),
      ])
      setError(null)
      setResumen(datosResumen)
      setVentas(datosHistorial.ventas ?? [])
      setPaginacion(datosHistorial.paginacion)
    } catch (err) {
      setError(err instanceof ErrorPeticion ? err.mensaje : 'No se pudieron cargar las ventas')
    } finally {
      setCargando(false)
    }
  }, [token, desde, hasta, tipo, estado, pagina])

  useEffect(() => {
    void Promise.resolve().then(cargar)
  }, [cargar])

  function refrescar() {
    void cargar()
  }

  function aplicarPreset(nuevo: Preset) {
    setPreset(nuevo)
    setPagina(1)
    if (nuevo === 'personalizado') {
      return
    }
    const fechaHoy = aISO(new Date())
    const dias = nuevo === 'hoy' ? 0 : nuevo === '7dias' ? 6 : 29
    setHasta(fechaHoy)
    setDesde(sumarDias(fechaHoy, -dias))
  }

  function cambiarDesde(valor: string) {
    if (!valor) return
    setPreset('personalizado')
    setDesde(valor)
    setPagina(1)
  }

  function cambiarHasta(valor: string) {
    if (!valor) return
    setPreset('personalizado')
    setHasta(valor)
    setPagina(1)
  }

  function cambiarTipo(valor: string) {
    setTipo(valor)
    setPagina(1)
  }

  function cambiarEstado(valor: string) {
    setEstado(valor)
    setPagina(1)
  }

  const verDetalle = useCallback(
    async (id: number) => {
      setCargandoDetalle(true)
      setError(null)
      try {
        const pedido = await api<DetallePedido>(`/api/pedidos/${id}`, { token })
        setDetalle(pedido)
      } catch (err) {
        setError(err instanceof ErrorPeticion ? err.mensaje : 'No se pudo cargar el detalle')
      } finally {
        setCargandoDetalle(false)
      }
    },
    [token],
  )

  return (
    <section className="flex flex-col gap-4">
      <EncabezadoPagina
        icono={ReceiptText}
        titulo="Ventas"
        descripcion="Ingresos, historial y platillos más vendidos de la cafetería"
      />

      <Tarjeta className="p-4">
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((opcion) => (
            <Boton
              key={opcion.valor}
              variante={preset === opcion.valor ? 'primario' : 'secundario'}
              onClick={() => aplicarPreset(opcion.valor)}
            >
              {opcion.etiqueta}
            </Boton>
          ))}
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Campo
            etiqueta="Desde"
            type="date"
            value={desde}
            max={hasta}
            onChange={(evento) => cambiarDesde(evento.target.value)}
            className="min-h-11"
          />
          <Campo
            etiqueta="Hasta"
            type="date"
            value={hasta}
            min={desde}
            onChange={(evento) => cambiarHasta(evento.target.value)}
            className="min-h-11"
          />
          <label className="flex flex-col gap-1 text-sm font-medium text-on-surface-variant">
            <span>Tipo de pedido</span>
            <select
              value={tipo}
              onChange={(evento) => cambiarTipo(evento.target.value)}
              className="min-h-11 w-full rounded-lg border border-outline bg-surface-container-lowest px-3 py-2 text-base text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="">Todos</option>
              <option value="anticipado">Anticipado</option>
              <option value="mostrador">Mostrador</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-on-surface-variant">
            <span>Estado</span>
            <select
              value={estado}
              onChange={(evento) => cambiarEstado(evento.target.value)}
              className="min-h-11 w-full rounded-lg border border-outline bg-surface-container-lowest px-3 py-2 text-base text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="">Todos</option>
              {ESTADOS.map((opcion) => (
                <option key={opcion} value={opcion}>
                  {opcion}
                </option>
              ))}
            </select>
          </label>
        </div>
      </Tarjeta>

      {error ? (
        <EstadoVacio
          titulo="No se pudieron cargar las ventas"
          descripcion={error}
          onReintentar={refrescar}
        />
      ) : cargando ? (
        <p className="text-on-surface-variant">Cargando ventas…</p>
      ) : (
        resumen && (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Tarjeta className="p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-on-surface-variant">
                  Ingresos
                </p>
                <p className="mt-1 font-heading text-2xl font-bold text-on-surface">
                  ${resumen.ingresos}
                </p>
              </Tarjeta>
              <Tarjeta className="p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-on-surface-variant">
                  Ventas
                </p>
                <p className="mt-1 font-heading text-2xl font-bold text-on-surface">
                  {resumen.numero_ventas}
                </p>
              </Tarjeta>
              <Tarjeta className="p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-on-surface-variant">
                  Ticket promedio
                </p>
                <p className="mt-1 font-heading text-2xl font-bold text-on-surface">
                  ${resumen.ticket_promedio}
                </p>
              </Tarjeta>
              <Tarjeta className="p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-on-surface-variant">
                  Desglose
                </p>
                <p className="mt-1 text-sm text-on-surface">
                  Anticipado: <strong>{resumen.desglose_tipo.anticipado}</strong> · Mostrador:{' '}
                  <strong>{resumen.desglose_tipo.mostrador}</strong>
                </p>
                <p className="text-sm text-on-surface">
                  En línea: <strong>{resumen.desglose_metodo_pago.online}</strong> · Efectivo:{' '}
                  <strong>{resumen.desglose_metodo_pago.efectivo}</strong>
                </p>
              </Tarjeta>
            </div>

            <div className="grid gap-3 lg:grid-cols-2">
              <Tarjeta className="p-4">
                <h2 className="font-heading text-lg font-bold text-on-surface">Evolución diaria</h2>
                <div className="mt-3">
                  <GraficaEvolucion datos={resumen.evolucion_diaria} />
                </div>
              </Tarjeta>
              <Tarjeta className="p-4">
                <h2 className="font-heading text-lg font-bold text-on-surface">
                  Platillos más vendidos
                </h2>
                <div className="mt-3">
                  <RankingPlatillos platillos={resumen.platillos_mas_vendidos} />
                </div>
              </Tarjeta>
            </div>

            <Tarjeta className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-heading text-lg font-bold text-on-surface">Historial</h2>
                <Boton variante="secundario" onClick={refrescar} disabled={cargando}>
                  <RefreshCw aria-hidden="true" className="size-4" />
                  Actualizar
                </Boton>
              </div>

              {ventas.length === 0 ? (
                <div className="mt-3">
                  <EstadoVacio
                    titulo="No hay ventas en el periodo"
                    descripcion="Prueba con otro rango de fechas o quita los filtros."
                  />
                </div>
              ) : (
                <>
                  <div className="mt-3 hidden overflow-x-auto rounded-xl border border-outline-variant md:block">
                    <table className="min-w-full text-left text-sm">
                      <thead className="bg-surface-container text-on-surface-variant">
                        <tr>
                          <th className="px-3 py-3 font-medium">Folio</th>
                          <th className="px-3 py-3 font-medium">Fecha</th>
                          <th className="px-3 py-3 font-medium">Cliente</th>
                          <th className="px-3 py-3 font-medium">Tipo</th>
                          <th className="px-3 py-3 font-medium">Estado</th>
                          <th className="px-3 py-3 font-medium">Método</th>
                          <th className="px-3 py-3 font-medium">Total</th>
                          <th className="px-3 py-3 font-medium">Detalle</th>
                        </tr>
                      </thead>
                      <tbody>
                        {ventas.map((venta) => (
                          <tr key={venta.id} className="border-t border-outline-variant">
                            <td className="px-3 py-3 font-mono font-medium text-on-surface">
                              {venta.folio}
                            </td>
                            <td className="px-3 py-3 text-on-surface-variant">
                              {venta.fecha.replace('T', ' ')}
                            </td>
                            <td className="px-3 py-3 text-on-surface">
                              {venta.cliente?.nombre ?? 'Mostrador'}
                            </td>
                            <td className="px-3 py-3 text-on-surface">
                              {ETIQUETA_TIPO[venta.tipo] ?? venta.tipo}
                            </td>
                            <td className="px-3 py-3">
                              <BadgeEstado estado={venta.estado} />
                            </td>
                            <td className="px-3 py-3 text-on-surface">
                              {ETIQUETA_METODO[venta.metodo_pago] ?? venta.metodo_pago}
                            </td>
                            <td className="px-3 py-3 font-medium text-on-surface">${venta.total}</td>
                            <td className="px-3 py-3">
                              <Boton
                                variante="secundario"
                                onClick={() => void verDetalle(venta.id)}
                                disabled={cargandoDetalle}
                              >
                                <Eye aria-hidden="true" className="size-4" />
                                Ver
                              </Boton>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <ul className="mt-3 flex flex-col gap-3 md:hidden">
                    {ventas.map((venta) => (
                      <li key={venta.id}>
                        <Tarjeta className="p-4">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <p className="font-mono font-bold text-on-surface">{venta.folio}</p>
                              <p className="text-xs text-on-surface-variant">
                                {venta.fecha.replace('T', ' ')} ·{' '}
                                {venta.cliente?.nombre ?? 'Mostrador'} ·{' '}
                                {ETIQUETA_TIPO[venta.tipo] ?? venta.tipo}
                              </p>
                              <p className="mt-1 text-sm text-on-surface">
                                {ETIQUETA_METODO[venta.metodo_pago] ?? venta.metodo_pago} · $
                                {venta.total}
                              </p>
                            </div>
                            <BadgeEstado estado={venta.estado} />
                          </div>
                          <div className="mt-3">
                            <Boton
                              variante="secundario"
                              onClick={() => void verDetalle(venta.id)}
                              disabled={cargandoDetalle}
                            >
                              <Eye aria-hidden="true" className="size-4" />
                              Ver detalle
                            </Boton>
                          </div>
                        </Tarjeta>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <Boton
                  variante="secundario"
                  disabled={pagina <= 1 || cargando}
                  onClick={() => setPagina((valor) => Math.max(1, valor - 1))}
                >
                  Anterior
                </Boton>
                <span className="text-sm text-on-surface-variant">
                  Página {paginacion.pagina} de {Math.max(paginacion.total_paginas, 1)}
                </span>
                <Boton
                  variante="secundario"
                  disabled={pagina >= paginacion.total_paginas || cargando}
                  onClick={() => setPagina((valor) => valor + 1)}
                >
                  Siguiente
                </Boton>
              </div>
            </Tarjeta>
          </>
        )
      )}

      {detalle && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-on-surface/40 p-4 sm:items-center">
          <button
            type="button"
            aria-label="Cerrar detalle"
            onClick={() => setDetalle(null)}
            className="absolute inset-0"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="detalle-venta-titulo"
            className="relative z-10 max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-xl bg-surface-container-lowest p-4 shadow-lg"
          >
            <div className="flex items-start justify-between gap-2">
              <h2 id="detalle-venta-titulo" className="font-heading text-lg font-bold text-on-surface">
                Venta {detalle.numero}
              </h2>
              <Boton variante="secundario" onClick={() => setDetalle(null)}>
                <X aria-hidden="true" className="size-4" />
                Cerrar
              </Boton>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <BadgeEstado estado={detalle.estado} />
              <span className="text-sm font-medium text-on-surface">Total ${detalle.total}</span>
            </div>

            {detalle.fecha_recoleccion && (
              <p className="mt-2 text-sm text-on-surface-variant">
                Recoger: {detalle.fecha_recoleccion.replace('T', ' ')}
              </p>
            )}

            <h3 className="mt-4 font-heading text-base font-bold text-on-surface">Platillos</h3>
            <ul className="mt-1 flex flex-col gap-1">
              {detalle.detalle.map((linea) => (
                <li
                  key={linea.menu_dia_id}
                  className="flex justify-between gap-2 text-sm text-on-surface"
                >
                  <span>
                    {linea.cantidad} × {linea.platillo}
                  </span>
                  <span className="font-medium">${linea.subtotal}</span>
                </li>
              ))}
            </ul>

            <h3 className="mt-4 font-heading text-base font-bold text-on-surface">Pago</h3>
            {detalle.pago ? (
              <p className="mt-1 text-sm text-on-surface">
                {ETIQUETA_METODO[detalle.pago.metodo] ?? detalle.pago.metodo} · $
                {detalle.pago.monto} · {detalle.pago.fecha.replace('T', ' ')}
              </p>
            ) : (
              <p className="mt-1 text-sm text-on-surface-variant">Sin pago registrado.</p>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
