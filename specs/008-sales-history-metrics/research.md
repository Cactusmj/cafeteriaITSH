# Phase 0 — Research: Historial de ventas y métricas

## Contexto

La feature se apoya en el esquema existente (`pedido`, `pago`, `pedido_detalle`,
`menu_dia`, `platillo`, `estado_pedido`, `usuario`). No se crean tablas ni
migraciones. El alcance es una vista de administrador y dos consultas REST.

## Decisiones

### 1. Definición de venta y fecha de la venta

**Decisión**: una venta es un registro de `pago` asociado a un pedido cuyo estado
actual no es `Cancelado`. La fecha de la venta es `pago.fecha`, no
`pedido.creado_en` ni `pedido.fecha_recoleccion`.

**Rationale**: el pago es el hecho económico que se quiere medir; usar la fecha de
pago hace que los totales coincidan con el dinero registrado y que un pedido
anticipado pagado hoy no se atribuya al día de recolección. Excluir `Cancelado`
evita contar pedidos que ya no representan una venta.

**Alternativas consideradas**:
- Contar por `pedido.creado_en`: incluiría pedidos no pagados y desfasaría las ventas.
- Contar por `fecha_recoleccion`: los pedidos anticipados se pagarían antes de la fecha
  de entrega y el reporte diario no coincidiría con la caja.
- Incluir cancelados con pago: inflaría ingresos y contradice la decisión de negocio.

### 2. Estrategia de agregación del resumen

**Decisión**: `GET /api/admin/ventas/resumen` ejecuta consultas agregadas
independientes sobre el mismo rango: totales, desglose por tipo, desglose por método,
serie diaria y top 5 de platillos. Los resultados se normalizan en el servicio.

**Rationale**: cada agregado tiene un `GROUP BY` distinto y se prueba por separado;
evita SQL con `JSON_OBJECT`/subconsultas difíciles de mantener. El volumen esperado
de una cafetería escolar hace aceptable el costo de varias consultas.

**Alternativas consideradas**:
- Una sola consulta con `JSON_ARRAYAGG`: menos viajes, pero difícil de testear y de
  tipar con `mysql2`.
- Agregar en Node tras traer todos los pagos: menos SQL, pero más memoria y peor
  rendimiento al crecer el historial.

### 3. Historial paginado en servidor

**Decisión**: `GET /api/admin/ventas` pagina en el servidor con `pagina` (desde 1) y
`tamano` (1–100, por defecto 20). Devuelve `total` y `total_paginas`, ordenado por
`pago.fecha DESC, pedido.id DESC`.

**Rationale**: evita enviar todo el historial al navegador y permite filtros
combinados por rango, tipo y estado sin lógica de paginación en el cliente.

**Alternativas consideradas**:
- Paginar en el cliente: simple al inicio, pero no escala y duplica el costo de red.
- Cursor por fecha: más eficiente en tablas enormes, innecesario para este alcance.

### 4. Rango de fechas, valores por defecto y días sin ventas

**Decisión**: las fechas se manejan como `YYYY-MM-DD` en horario local de la
cafetería. El rango es semiabierto: desde las 00:00 del día `desde` hasta las 00:00
del día siguiente a `hasta`. Si no se envían fechas, se usan los últimos 7 días
(hoy incluido). Se rechazan rangos invertidos o de más de 366 días. La serie diaria
incluye todos los días del rango y rellena con cero los días sin pagos.

**Rationale**: el rango semiabierto evita perder pagos del último día por horas y
minutos; el relleno de ceros hace que la gráfica refleje la ausencia de ventas.

**Alternativas consideradas**:
- `BETWEEN desde AND hasta` con fechas sin hora: perdería los pagos después de
  medianoche del último día.
- Devolver solo días con ventas: la gráfica mostraría huecos engañosos.

**Nota de implementación**: el rango máximo y el relleno de días se calculan en el
servicio con fechas locales; no se delega a la zona horaria del navegador.

### 5. Validación y contrato de errores

**Decisión**: validar `req.query` con zod (`src/schemas/ventas.schemas.ts`) y usar
`validar()`; los errores de negocio usan `ErrorAplicacion` con el formato existente
`{ error: { codigo, mensaje } }`.

**Rationale**: mantiene consistencia con el resto del backend y evita exponer
detalles internos. Los parámetros inválidos responden 400 antes de tocar la base.

**Alternativas consideradas**:
- Validación manual en el controlador: repite lógica y es más propensa a inconsistencias.
- Validar solo en el frontend: no protege la API.

### 6. Autorización y montaje de rutas

**Decisión**: montar `GET /api/admin/ventas/resumen` y `GET /api/admin/ventas` en un
router nuevo bajo `/api/admin/ventas`, con `autenticar` + `autorizarRol(ROL.ADMINISTRADOR)`.
El detalle reutiliza `GET /api/pedidos/:id`, que ya permite al administrador ver
cualquier pedido.

**Rationale**: reutiliza la infraestructura de JWT y roles; el detalle ya tiene la
regla de autorización correcta y evita duplicar la consulta de líneas y pago.

**Alternativas consideradas**:
- Crear `GET /api/admin/ventas/:id`: duplicaría `obtenerPedidoPorId` y su control de
  acceso sin aportar nada.
- Incluir el detalle completo en el historial: enviaría datos innecesarios en cada página.

### 7. Representación de la evolución diaria sin dependencias

**Decisión**: dibujar la serie diaria con un SVG ligero (línea/área) generado en
React, sin librería de gráficas, y acompañarlo de un resumen textual accesible con
el total del periodo y los días con más ingresos. El top de platillos se muestra con
barras horizontales CSS.

**Rationale**: no agrega dependencias, funciona con cualquier cantidad de días del
rango y mantiene el objetivo de rendimiento. La información no depende solo del
color ni de la forma.

**Alternativas consideradas**:
- Recharts/Chart.js: resuelve el dibujo, pero agrega peso y una dependencia no
  justificada para una sola vista.
- Solo tabla de días: accesible, pero pierde la lectura rápida de tendencia.

### 8. Comportamiento responsive y detalle

**Decisión**: el resumen usa tarjetas y una gráfica que se adapta al ancho; el
historial usa una tabla en escritorio y una lista de tarjetas en móvil, sin exigir
desplazamiento horizontal. El detalle se abre en un diálogo superpuesto y conserva
el rango, filtros y página porque el estado vive en la página.

**Rationale**: cumple el área táctil mínima y la legibilidad en ambos tamaños; el
diálogo evita navegar fuera del historial y perder el contexto.

**Alternativas consideradas**:
- Navegar a una página de detalle: rompe el flujo y obliga a reconstruir filtros.
- Un modal con librería externa: innecesario; se resuelve con React y Tailwind.

### 9. Pruebas

**Decisión**: pruebas de servicio con `pool.execute` mockeado para totales,
desgloses, relleno de días, filtros y paginación; pruebas de permisos con servidor
efímero (`crearApp()` + `firmar()`) para 401/403 y validación 400; prueba de la
página con `fetch` mockeado para filtros, detalle y estados vacíos.

**Rationale**: sigue el patrón del repositorio y cubre la lógica crítica sin exigir
MySQL en `npm test`.

**Alternativas consideradas**:
- Solo pruebas de integración con MySQL: más lentas y no corren en el flujo normal.
- Solo pruebas de UI: no validan los agregados ni la exclusión de cancelados.

### 10. Sin migraciones ni dependencias nuevas

**Decisión**: no se crean tablas, columnas, índices ni dependencias. Se usan los
índices existentes y el volumen esperado; la consulta se filtra por `pago.fecha` y
se une por `pedido_id`/`estado_id`.

**Rationale**: el esquema ya contiene toda la información. Evita una migración y
mantiene el sprint acotado.

**Alternativas consideradas**:
- Añadir `idx_pago_fecha`: mejoraría consultas grandes, pero requiere migración y no
  es necesario para el volumen de una cafetería escolar; se puede evaluar después.

## Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Diferencias de zona horaria entre Node y MySQL | Usar fechas locales y rango半abierto; documentar la suposición de que app y BD comparten zona. |
| Muchas consultas por carga | Ejecutar las agregaciones en paralelo y paginar el historial; no hay sondeo automático. |
| Rangos muy amplios generan muchos puntos diarios | Límite de 366 días y SVG escalable; el resumen textual sigue siendo legible. |
| Datos históricos con más de un pago por pedido | El esquema tiene `pago.pedido_id UNIQUE`; se asume un pago por pedido. |

## Resolución de incógnitas

No quedan marcas `NEEDS CLARIFICATION`. Las decisiones de negocio (venta = pago no
cancelado, rango por defecto de 7 días, detalle sin perder filtros, máximo 366 días)
quedaron registradas en `spec.md` y en la sección de clarificaciones.
