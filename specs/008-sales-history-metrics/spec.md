# Feature Specification: Historial de ventas y métricas

**Feature Branch**: `008-sales-history-metrics`

**Created**: 2026-11-02

**Status**: Draft

**Input**: User description: "Añadir al administrador un historial de ventas y un panel de métricas con ingresos, número de ventas, ticket promedio, desglose por tipo y método de pago, ventas por día y platillos más vendidos, con filtros por rango de fechas, tipo y estado, y detalle de cada venta."

## Clarifications

### Session 2026-11-02

- Q: ¿Qué pedidos cuentan como venta? A: Los pagos de pedidos no cancelados; los pedidos cancelados y los no pagados quedan fuera de ingresos, métricas e historial.
- Q: ¿Qué rango se muestra al abrir la vista? A: Los últimos 7 días, con accesos rápidos a Hoy, 7 días, 30 días y rango personalizado.
- Q: ¿Se puede consultar el detalle de una venta? A: Sí, desde el historial, sin perder los filtros aplicados.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Resumen de ventas por periodo (Priority: P1)

El administrador abre la vista de ventas y consulta, para el periodo seleccionado, los
ingresos totales, el número de ventas, el ticket promedio y el desglose por tipo de pedido
y método de pago. Por defecto ve los últimos 7 días y puede cambiar a Hoy, 30 días o un
rango personalizado.

**Why this priority**: Es la razón principal de la funcionalidad: dar al administrador una
visión rápida y confiable de lo vendido sin revisar pedido por pedido.

**Independent Test**: Registrar ventas anticipadas y de mostrador con métodos de pago
distintos, abrir la vista de ventas y verificar que los importes y conteos coinciden con los
pagos registrados en el periodo.

**Acceptance Scenarios**:

1. **Given** un administrador autenticado y ventas registradas en el periodo, **When** abre la vista de ventas, **Then** ve ingresos, número de ventas, ticket promedio y desglose por tipo y método de pago.
2. **Given** un periodo sin ventas, **When** el administrador lo consulta, **Then** ve importes en cero y un estado vacío claro, sin errores.
3. **Given** un rango de fechas distinto, **When** el administrador lo aplica, **Then** el resumen se recalcula solo con las ventas de ese rango.

---

### User Story 2 - Historial de ventas con filtros y detalle (Priority: P1)

El administrador revisa la lista de ventas del periodo, filtra por rango de fechas, tipo de
pedido y estado, navega entre páginas y abre el detalle de una venta para consultar sus
platillos, total y pago sin perder los filtros.

**Why this priority**: Permite auditar y explicar los importes del resumen; sin historial,
las métricas no serían verificables.

**Independent Test**: Con varias ventas registradas, filtrar el historial por tipo y estado,
abrir una venta y comprobar que el detalle corresponde y que al cerrarlo se conservan los
filtros y la página.

**Acceptance Scenarios**:

1. **Given** ventas registradas, **When** el administrador abre el historial, **Then** ve las ventas de la más reciente a la más antigua con folio, fecha, cliente, tipo, estado, método de pago y total.
2. **Given** el historial con varias ventas, **When** aplica un filtro de rango, tipo o estado, **Then** la lista muestra solo las ventas que cumplen los filtros.
3. **Given** una venta del historial, **When** el administrador abre su detalle, **Then** ve folio, cliente, estado, platillos, cantidades, total y datos del pago.
4. **Given** un detalle abierto, **When** el administrador lo cierra, **Then** conserva el rango, los filtros y la página del historial.

---

### User Story 3 - Platillos más vendidos y evolución diaria (Priority: P2)

El administrador identifica los platillos más vendidos por cantidad e ingresos y revisa la
evolución diaria de las ventas para apoyar la preparación y las compras del día.

**Why this priority**: Aporta valor adicional para la operación, pero el historial y el
resumen ya entregan valor por sí solos.

**Independent Test**: Registrar ventas con varios platillos en días distintos y verificar
que el ranking y la serie diaria coinciden con las cantidades e importes vendidos.

**Acceptance Scenarios**:

1. **Given** ventas con varios platillos en el periodo, **When** el administrador consulta el resumen, **Then** ve los platillos ordenados por cantidad vendida e ingresos.
2. **Given** un periodo con ventas en varios días, **When** el administrador revisa la evolución diaria, **Then** ve todos los días del rango, con cero en los días sin ventas.

---

### Edge Cases

- El periodo no tiene ventas: el resumen muestra ceros y el historial un estado vacío, no un error.
- El administrador elige una fecha inicial posterior a la final o un rango mayor a 366 días: recibe un mensaje claro y puede corregirlo.
- Un pedido fue pagado y después cancelado: su pago no cuenta como venta ni aparece en el historial de ventas.
- Un pedido sigue pendiente de pago: no aparece en el historial de ventas ni en las métricas.
- Un pedido de mostrador no tiene cliente registrado: el historial lo identifica como venta de mostrador.
- Una venta ocurre cerca de la medianoche: se asigna al día local en que se registró el pago.
- El administrador cambia el rango o los filtros después de abrir un detalle: al cerrarlo se mantiene la última selección aplicada.
- La consulta de ventas falla por un problema temporal: la vista muestra un mensaje claro y permite reintentar.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001** [Ubicuo]: El sistema deberá restringir el historial de ventas y las métricas al rol administrador.
- **FR-002** [Evento]: Cuando el administrador abra la vista de ventas, el sistema deberá mostrar por defecto el rango de los últimos 7 días.
- **FR-003** [Ubicuo]: El sistema deberá permitir elegir Hoy, últimos 7 días, últimos 30 días o un rango personalizado.
- **FR-004** [Ubicuo]: El sistema deberá calcular los ingresos como la suma de los pagos de pedidos no cancelados cuya fecha de pago esté dentro del rango seleccionado.
- **FR-005** [Ubicuo]: El sistema deberá mostrar el número de ventas, el ticket promedio, el desglose por tipo de pedido y el desglose por método de pago.
- **FR-006** [Ubicuo]: El sistema deberá mostrar la evolución diaria de ingresos del periodo, incluyendo los días sin ventas con valor cero.
- **FR-007** [Ubicuo]: El sistema deberá mostrar los cinco platillos más vendidos del periodo por cantidad e ingresos.
- **FR-008** [Evento]: Cuando el administrador consulte el historial, el sistema deberá mostrar las ventas paginadas de la más reciente a la más antigua con folio, fecha, cliente, tipo, estado, método de pago y total.
- **FR-009** [Ubicuo]: El sistema deberá permitir filtrar el historial por rango de fechas, tipo de pedido y estado.
- **FR-010** [Evento]: Cuando el administrador abra una venta, el sistema deberá mostrar su detalle sin perder el rango, los filtros ni la página del historial.
- **FR-011** [No deseado]: Si el rango de fechas es inválido o supera 366 días, el sistema deberá rechazarlo con un mensaje claro.
- **FR-012** [No deseado]: Si no hay ventas en el rango, el sistema deberá mostrar importes en cero y un estado vacío.
- **FR-013** [Ubicuo]: El sistema deberá excluir de ingresos, métricas e historial los pedidos no pagados y los cancelados.
- **FR-014** [Ubicuo]: El sistema deberá validar los parámetros de consulta y no exponer detalles internos en los errores.
- **FR-015** [Estado]: Mientras se cargan los datos, el sistema deberá mostrar un estado de carga; si la consulta falla, deberá permitir reintentar.
- **FR-016** [Ubicuo]: La vista de ventas deberá ser usable en móvil y escritorio, con controles táctiles de al menos 44 px.
- **FR-017** [Ubicuo]: El sistema deberá calcular el ticket promedio como ingresos del periodo divididos entre el número de ventas, mostrando cero cuando no haya ventas.

### Key Entities *(include if feature involves data)*

- **Venta**: Pago confirmado de un pedido no cancelado; incluye fecha de pago, monto, método de pago, tipo de pedido, estado actual, cliente y folio.
- **Periodo de ventas**: Rango de fechas elegido por el administrador para consultar el resumen y el historial.
- **Resumen de ventas**: Agregados del periodo: ingresos, número de ventas, ticket promedio, desglose por tipo, desglose por método, evolución diaria y platillos más vendidos.
- **Detalle de venta**: Platillos, cantidades, precios, total y datos del pago de una venta concreta.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Los ingresos mostrados coinciden al 100 % con la suma de los pagos de pedidos no cancelados del periodo seleccionado.
- **SC-002**: El 0 % de los pedidos no pagados o cancelados aparece en las métricas o en el historial de ventas.
- **SC-003**: El administrador consulta un periodo y abre el detalle de una venta en menos de 1 minuto.
- **SC-004**: El resumen de ventas se muestra en menos de 2 segundos en condiciones normales de operación.
- **SC-005**: Al menos el 90 % de los administradores completa una consulta de ventas sin asistencia.
- **SC-006**: La vista de ventas se puede usar en un teléfono móvil sin desplazamientos horizontales obligatorios.

## Assumptions

- Cada pedido tiene como máximo un pago registrado.
- La fecha de venta corresponde a la fecha de pago en horario local de la cafetería.
- Los pedidos cancelados no se consideran ventas aunque conserven un pago registrado; no se gestionan reembolsos en este alcance.
- El rango máximo consultable es de 366 días.
- El historial incluye ventas anticipadas y de mostrador por igual.
- Los datos existentes de pedidos y pagos son suficientes; no se requiere capturar información adicional del cliente.
- La funcionalidad se valida con una demostración ante la patrocinadora antes de cerrar el sprint.

## Fuera del alcance

- Exportación de reportes a CSV, PDF u otros formatos.
- Reembolsos, notas de crédito o conciliación de pagos cancelados.
- Gráficas interactivas, pronósticos, metas de venta o comparaciones entre sucursales.
- Inventario, compras, proveedores o control de mermas.
- Configuración de impuestos, descuentos o promociones.
- Paneles personalizados o métricas de otros roles.
