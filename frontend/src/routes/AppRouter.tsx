import { Navigate, Route, Routes } from 'react-router-dom'
import { LayoutPorRol } from '../components/layout/LayoutPorRol'
import { useSesion } from '../lib/useSesion'
import { INICIO_POR_ROL } from '../lib/sesion'
import { Usuarios } from '../pages/admin/Usuarios'
import { InicioAdmin } from '../pages/admin/InicioAdmin'
import { Platillos } from '../pages/admin/Platillos'
import { MenuDelDia } from '../pages/admin/MenuDelDia'
import { Ventas } from '../pages/admin/Ventas'
import { Caja } from '../pages/caja/Caja'
import { Entregas } from '../pages/caja/Entregas'
import { Login } from '../pages/clientes/Login'
import { Menu } from '../pages/clientes/Menu'
import { ConfirmarPedido } from '../pages/clientes/ConfirmarPedido'
import { MisPedidos } from '../pages/clientes/MisPedidos'
import { Registro } from '../pages/clientes/Registro'
import { Cocina } from '../pages/cocina/Cocina'
import { RutaPorRol } from './RutaPorRol'
import { RutaProtegida } from './RutaProtegida'

/** Redirige a la ruta inicial según la sesión. */
function Inicio() {
  const { usuario } = useSesion()
  if (!usuario) {
    return <Navigate to="/login" replace />
  }
  return <Navigate to={INICIO_POR_ROL[usuario.rol]} replace />
}

/** Tabla de rutas de la aplicación (sin router propio). */
export function AppRouter() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/registro" element={<Registro />} />

      <Route element={<RutaProtegida />}>
        <Route element={<LayoutPorRol />}>
          <Route path="/menu" element={<Menu />} />

          <Route element={<RutaPorRol roles={['usuario']} />}>
            <Route path="/mis-pedidos" element={<MisPedidos />} />
            <Route path="/confirmar-pedido" element={<ConfirmarPedido />} />
          </Route>

          <Route element={<RutaPorRol roles={['administrador']} />}>
            <Route path="/admin" element={<InicioAdmin />} />
            <Route path="/admin/usuarios" element={<Usuarios />} />
            <Route path="/admin/platillos" element={<Platillos />} />
            <Route path="/admin/menu" element={<MenuDelDia />} />
            <Route path="/admin/ventas" element={<Ventas />} />
          </Route>
          <Route element={<RutaPorRol roles={['cajero']} />}>
            <Route path="/caja" element={<Caja />} />
            <Route path="/caja/entregas" element={<Entregas />} />
          </Route>
          <Route element={<RutaPorRol roles={['cocinero']} />}>
            <Route path="/cocina" element={<Cocina />} />
          </Route>
        </Route>
      </Route>

      <Route path="/" element={<Inicio />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
