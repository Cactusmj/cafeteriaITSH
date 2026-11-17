# Contrato de API: Historial de ventas y métricas

**Ruta**: `GET /api/admin/ventas/*`
**Feature**: 008-sales-history-metrics
**Versión**: 1.0.0

## Resumen

Endpoints de solo lectura, protegidos por rol, para el panel de ventas del administrador. Permiten consultar ingresos agregados, desgloses y una lista paginada con detalles.

## Endpoints

### Resumen (`GET /api/admin/ventas/resumen`)

**Objetivo**: Devuelve los totales del periodo seleccionado, desgloses y ranking.

#### Parámetros de consulta (`req.query`)

| Parámetro | Tipo | Requerido | Descripción |
|-----------|------|----------|-------------|
| `desde`    | `string` | No | Inicio del rango (YYYY-MM-DD). Si no se provee, se usan los últimos 7 días. |
| `hasta`    | `string` | No | Fin del rango (YYYY-MM-DD, medioabierto: hasta las 00:00 del día siguiente). Si no se provee, se usa hoy. |
| `tipo`     | `string` | No | Filtrar por tipo de pedido: `anticipado` o `mostrador`. Sin filtro si no se envía. |
| `estado`   | `string` | No | Filtrar por estado de pedido (`Pendiente`, `Pagado`, `En preparación`, `Listo`, `Entregado`, `Cancelado`). Sin filtro si no se envía. |

#### Validaciones

- `desde` y `hasta` deben ser `YYYY-MM-DD` válidos.
- El rango no puede superar 366 días.
- `desde` debe ser <= `hasta` (ordenado por fecha local).
- `tipo`, si presente, debe ser `anticipado` o `mostrador`.
- `estado`, si presente, debe coincidir con un nombre existente en `estado_pedido`.

#### Respuesta exitosa (200)

```json
{
  "ingresos": "1234.56",
  "numero_ventas": 42,
  "ticket_promedio": "29.39",
  "desglose_tipo": {
    "anticipado": 28,
    "mostrador": 14
  },
  "desglose_metodo_pago": {
    "online": 35,
    "efectivo": 7
  },
  "evolucion_diaria": [
    { "fecha": "2026-10-13", "ingresos": "450.00" },
    { "fecha": "2026-10-14", "ingresos": "320.75" }
  ],
  "platillos_mas_vendidos": [
    { "platillo": "Café Premium", "cantidad": 30, "ingresos": "420.00" },
    { "platillo": "Pastel de Chocolate", "cantidad": 25, "ingresos": "375.00" }
  ]
}
```

#### Errores

- **400** – `VALIDACION` si los parámetros son inválidos (incluye fecha o rango inválido, `tipo`/`estado` no permitidos).
- **403** – `PROHIBIDO` si el rol no es `administrador`.

### Historial (`GET /api/admin/ventas`)

**Objetivo**: Lista paginada de ventas para el periodo seleccionado, con filtros opcionales.

#### Parámetros de consulta (`req.query`)

| Parámetro | Tipo | Requerido | Descripción |
|-----------|------|----------|-------------|
| `desde`    | `string` | No | Inicio del rango (YYYY-MM-DD). Sin defecto: últimos 7 días. |
| `hasta`    | `string` | No | Fin del rango (YYYY-MM-DD). Sin defecto: hoy. |
| `tipo`     | `string` | No | Filtrar por tipo: `anticipado` o `mostrador`. |
| `estado`   | `string` | No | Filtrar por estado (`Pendiente`, `Pagado`, `En preparación`, `Listo`, `Entregado`, `Cancelado`). |
| `pagina`   | `number` | No | Página (1-indexada). Sin defecto: 1. |
| `tamano`   | `number` | No | Elementos por página (1-100). Sin defecto: 20. |

#### Validaciones

- `desde`/`hasta` como en el endpoint anterior.
- `tamano` máximo 100.
- El historial solo incluye ventas con `pago.fecha` dentro del rango y `estado_pedido.nombre != 'Cancelado'`.

#### Respuesta exitosa (200)

```json
{
  "ventas": [
    {
      "id": 14,
      "folio": "PED-ABC123",
      "fecha": "2026-10-13T14:30:00",
      "cliente": {
        "id": 5,
        "nombre": "Ana Pérez",
        "correo": "ana@itssh.edu.mx"
      },
      "tipo": "anticipado",
      "estado": "Pagado",
      "metodo_pago": "online",
      "total": "85.00"
    }
  ],
  "paginacion": {
    "pagina": 1,
    "tamano": 20,
    "total": 42,
    "total_paginas": 3
  }
}
```

#### Detalle de venta (`GET /api/pedidos/:id`)

Cada venta del historial incluye `id` (identificador del pedido) para reutilizar el endpoint existente `GET /api/pedidos/:id`, que ya permite al administrador ver cualquier pedido.

## Roles y permisos

| Rol | `/api/admin/ventas/resumen` | `/api/admin/ventas` | Motivo |
|-----|-----------------------------|-------------------|--------|
| `administrador` | ✅ | ✅ | Acceso completo a ventas. |
| `cajero` | ❌ | ❌ | Sin permiso (403). |
| `cocinero` | ❌ | ❌ | Sin permiso (403). |
| `usuario` (alumno/docente) | ❌ | ❌ | Sin permiso (403). |

## Persistencia y transacciones

- Las consultas son de solo lectura; no se modifican filas.
- Uso de `SELECT` con joins sobre `pedido`, `pago`, `pedido_detalle`, `menu_dia`, `platillo`, `estado_pedido`.
- Las fechas se comparan en horario local del servidor (`YYYY-MM-DD`).

## Formato de error (todos los endpoints)

```json
{
  "error": {
    "codigo": "CODIGO_ERROR",
    "mensaje": "Descripción para el usuario"
  }
}
```

Códigos de error: `VALIDACION`, `PROHIBIDO`, `NO_ENCONTRADO`, `ERROR_INTERNO`.

## Nota de seguridad

- Los datos sensibles de tarjetas nunca están presentes (`pago.referencia` solo es de validación).
- La consulta se ejecuta con el usuario de la base de datos configurado en `.env`.

## Plan de validación

El `quickstart.md` incluye escenarios reales de lectura y verificación para ambos endpoints.
