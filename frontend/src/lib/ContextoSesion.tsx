import { useEffect, useRef, useState, type ReactNode } from 'react'
import { api } from './api'
import { ContextoSesion, type ValorSesion } from './useSesion'
import {
  CLAVE_TOKEN,
  CLAVE_USUARIO,
  EVENTO_SESION_EXPIRADA,
  esUsuarioSesion,
  guardarSesion,
  leerSesionConEstado,
  limpiarSesion,
  type UsuarioSesion,
} from './sesion'

interface RespuestaSesion {
  token: string
  usuario: UsuarioSesion
}

export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [inicial] = useState(leerSesionConEstado)
  const [usuario, setUsuario] = useState<UsuarioSesion | null>(inicial.sesion?.usuario ?? null)
  const [token, setToken] = useState<string | null>(inicial.sesion?.token ?? null)
  const [sesionExpirada, setSesionExpirada] = useState(inicial.expirada)
  const tokenRefrescado = useRef<string | null>(null)

  useEffect(() => {
    if (inicial.expirada || inicial.invalida) {
      limpiarSesion()
    }
  }, [inicial.expirada, inicial.invalida])

  useEffect(() => {
    function manejarSesionExpirada() {
      setToken(null)
      setUsuario(null)
      setSesionExpirada(true)
    }

    window.addEventListener(EVENTO_SESION_EXPIRADA, manejarSesionExpirada)
    return () => window.removeEventListener(EVENTO_SESION_EXPIRADA, manejarSesionExpirada)
  }, [])

  useEffect(() => {
    if (!token || tokenRefrescado.current === token) {
      return
    }
    tokenRefrescado.current = token
    let activo = true

    void Promise.resolve().then(async () => {
      try {
        const respuesta = await api<{ usuario: unknown }>('/api/auth/me', { token })
        if (!activo || !esUsuarioSesion(respuesta.usuario)) {
          return
        }
        guardarSesion(token, respuesta.usuario)
        setUsuario(respuesta.usuario)
        setSesionExpirada(false)
      } catch {
        // El 401 ya limpia la sesión; un fallo de red conserva la sesión local.
      }
    })

    return () => {
      activo = false
    }
  }, [token])

  useEffect(() => {
    function sincronizarSesion(evento: StorageEvent) {
      if (
        evento.key !== null &&
        evento.key !== CLAVE_TOKEN &&
        evento.key !== CLAVE_USUARIO
      ) {
        return
      }

      const resultado = leerSesionConEstado()
      if (resultado.sesion) {
        setToken(resultado.sesion.token)
        setUsuario(resultado.sesion.usuario)
        setSesionExpirada(false)
        return
      }

      setToken(null)
      setUsuario(null)
      setSesionExpirada(resultado.expirada)
      if (resultado.expirada || resultado.invalida) {
        limpiarSesion()
      }
    }

    window.addEventListener('storage', sincronizarSesion)
    return () => window.removeEventListener('storage', sincronizarSesion)
  }, [])

  function aplicarSesion(respuesta: RespuestaSesion): UsuarioSesion {
    guardarSesion(respuesta.token, respuesta.usuario)
    setToken(respuesta.token)
    setUsuario(respuesta.usuario)
    setSesionExpirada(false)
    return respuesta.usuario
  }

  const valor: ValorSesion = {
    usuario,
    token,
    sesionExpirada,
    iniciarSesion: async (correo, password) => {
      const respuesta = await api<RespuestaSesion>('/api/auth/login', {
        metodo: 'POST',
        cuerpo: { correo, password },
      })
      return aplicarSesion(respuesta)
    },
    registrar: async (datos) => {
      const respuesta = await api<RespuestaSesion>('/api/auth/register', {
        metodo: 'POST',
        cuerpo: datos,
      })
      return aplicarSesion(respuesta)
    },
    cerrarSesion: () => {
      limpiarSesion()
      setToken(null)
      setUsuario(null)
      setSesionExpirada(false)
    },
  }

  return <ContextoSesion.Provider value={valor}>{children}</ContextoSesion.Provider>
}
