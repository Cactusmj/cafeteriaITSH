# Phase 1 — Data Model: Historial de ventas y métricas

## Resumen del alcance

No hay nuevas tablas. Se añade un índice aditivo (`migrations/005_idx_pago_fecha.sql`,
`CREATE INDEX idx_pago_fecha ON pago(fecha)`) para los rangos por fecha de pago; el
resto del esquema existente se reutiliza tal cual: `pedido`, `pago`, `pedido_detalle`,
`menu_dia`, `platillo`, `estado_pedido`, `usuario`.

**Ventajas clave**:
- Aprovecha los esquemas ya probados y mantenidos.
- Una única migración, aditiva y sin cambios estructurales: no migra datos.
- Limita el historial de ventas a pagos no cancelados (siguiendo la definición establecida).

## Entidades y campos relevantes

### Pago (`pago`)
- `id`, `pedido_id`, `metodo`, `monto`, `referencia`, `registrado_por`, `fecha`
- Un pago por pedido (constraint UNIQUE).

### Pedido (`pedido`)
- `id`, `numero`, `tipo`, `estado_id`, `usuario_id`, `fecha_recoleccion`, `total`, `fecha`, etc.
- Los estados actuales: `Pendiente`, `Pagado`, `En preparación`, `Listo`, `Entregado`, `Cancelado`.

### Pedido Detalle (`pedido_detalle`)
- `pedido_id`, `menu_dia_id`, `cantidad`, `precio_unitario`, `subtotal`.
- Vincula cada línea del pedido con un menú del día.

### Menú del Día (`menu_dia`)
- `id`, `fecha`, `platillo_id`, `precio`, `disponible`, `especial`.
- Platillo disponible por día.

### Platillo (`platillo`)
- `id`, `nombre`, `categoria`, `descripcion`, `activo`.

### Estado del Pedido (`estado_pedido`)
- `id`, `nombre`, `orden`.
- Usado para validar transiciones y filtrar.

### Usuario (`usuario`)
- `id`, `correo`, `rol_id`.

## Requisitos de validación

### Filtro por estado de pedido
- Rango de fechas: `desde`, `hasta` (ambos `YYYY-MM-DD`, medioabierto: 00:00 del inicio hasta 00:00 del día siguiente al final).
- Estado del pedido: filtro opcional `estado`; si se recibe, se valida contra la lista de estados de `estado_pedido` en el controlador/esquema.
- Rango máximo: 366 días.
- Valores por defecto: últimos 7 días, orden por `pago.fecha DESC, pedido.id DESC`.
- Paginación: `pagina` (desde 1), `tamano` (1-100; 20 por defecto).

### Resumen de métricas agregadas
- Consulta de ingresos: `SUM(pago.monto)` filtrado por pago.fecha y `estado_pedido.nombre != 'Cancelado'`.
- Conteo de ventas: `COUNT(DISTINCT pedido.id)` mismo filtro.
- Ticket promedio: `SUM(pago.monto) / COUNT(DISTINCT pedido.id)` (cero si no hay ventas).
- Desglose por tipo de pedido: `COUNT(DISTINCT CASE WHEN pedido.tipo = 'anticipado' THEN pedido.id END)`.
- Desglose por método de pago: `COUNT(DISTINCT CASE WHEN pago.metodo = 'online' THEN pago.id END)`.
- Serie diaria de ingresos: `DATE(pago.fecha)` como agrupación, incluye días sin ventas con `0`.
- Top 5 de platillos más vendidos: `SUM(pedido_detalle.cantidad)` agrupado por `platillo.nombre`.

## Filtros y criterios de exclusión

- Exclude pedidos con estado `Cancelado` (sea cual sea el estado del pago).
- Exclude pedidos sin pago (tras `WHERE EXISTS (SELECT 1 FROM pago WHERE pago.pedido_id = pedido.id)`).
- La validación de fecha y rango máximo está en el nivel del controlador.

## Reutilización de componentes existentes

- `obtenerPedidoPorId` del servicio de pedidos: se usa para el detalle del historial (incluye líneas y pago).
- `validar()` de `src/utils/validar.ts` para req.query.
- La autorización por rol reutiliza `autenticar`, `autorizarRol`.

## Contratos

- Se documentan en `contracts/ventas-api.md` (ver a continuación).
- No hay esquemas nuevos (el contrato de API define los parámetros).

## Nombres de campos clave

- `pago.fecha`: la columna de tipo `TIMESTAMP` que define la fecha de venta.
- `estado_pedido.nombre`: usado para excluir cancelados.
- `pedido.tipo`: para desglose tipo de pedido.
- `pago.metodo`: para desglose por método de pago.
- `platillo.nombre`: para top de platillos más vendidos.

## Suposiciones y dependencias

1. No hay más de un pago por pedido (constraint `pago.pedido_id UNIQUE`).
2. El historial de ventas solo considera pedidos con `pago.fecha` dentro del rango; la fecha de pago es la definición de fecha de venta.
3. El rango máximo y el relleno de días se implementan en el servicio.
4. Las rutas admin están bajo `/api/admin/ventas` con `ROL.ADMINISTRADOR`.
5. La paginación se aplica solo al historial (`/api/admin/ventas`); el resumen es un solo JSON.

## Relaciones

```
Pedido --- Estado Pedido (uno a muchos)
Pedido --- Pago (uno a uno)
Pedido --- Pedido Detalle (uno a muchos)
Pedido Detalle --- Menu Día (muchos a uno)
Menu Día --- Platillo (muchos a uno)
Pedido --- Usuario (mucho a uno)
```

## Notas de diseño

- No hay agregaciones anidadas; el servicio ejecuta SQL simple para cada métrica.
- La serie diaria se genera con `DATE(pago.fecha)`; días sin ventas producen `0`.
- La paginación usa `LIMIT`/`OFFSET` sobre `pago.fecha` y `pedido.id`.
- El orden de las columnas (`folio, fecha, cliente, tipo, estado, método de pago, total`) está predefinido.
