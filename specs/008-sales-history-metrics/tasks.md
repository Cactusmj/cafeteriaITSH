# Tasks: Historial de ventas y métricas

**Input**: Design documents from `/specs/008-sales-history-metrics/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: Incluidos y **requeridos** por el Principio V de la constitución y
por los criterios de la spec (servicio con `pool` mockeado, permisos con
servidor efímero y ampliación de `rutas.test.tsx`).

**Organization**: Tareas agrupadas por historia de usuario para permitir
implementación y prueba independientes.

> **Mapeo de historias**: `[US1]` = resumen de ventas por periodo.
> `[US2]` = historial con filtros y detalle. `[US3]` = platillos más
> vendidos y evolución diaria.

## Formato: `[ID] [P?] [Story] Descripción`

- **[P]**: Puede ejecutarse en paralelo (archivos distintos, sin dependencias)
- **[Story]**: Historia a la que pertenece (US1, US2, US3)
- Rutas de archivo exactas en cada tarea

## Convención de rutas

- Backend: `backend/src/` (`routes` → `controllers` → `services` → `schemas`)
- Pruebas: `backend/tests/*.test.ts`
- Frontend: `frontend/src/`
- Esquema: `migrations/`

---

## Fase 1: Setup

**Purpose**: Índice para los rangos por fecha de pago; el resto de la
infraestructura existe.

- [x] T001 Crear `migrations/005_idx_pago_fecha.sql` (`CREATE INDEX idx_pago_fecha ON pago(fecha)`) y documentarla en `docs/ejecutar-migraciones.md` (ejecutar una sola vez con `cmd /c "mysql ... < migrations\005_idx_pago_fecha.sql"`)

---

## Fase 2: Foundational (Prerequisitos bloqueantes)

**Purpose**: Esquema de validación de la consulta. Bloquea el controlador y
las historias.

**⚠️ CRITICAL**: Ninguna historia puede empezar hasta terminar esta fase

- [x] T002 [P] Crear `backend/src/schemas/ventas.schemas.ts` para `desde`, `hasta`, `tipo`, `estado`, `pagina`, `tamano`: fechas `YYYY-MM-DD` válidas, `desde <= hasta`, máximo 366 días, `tipo` ∈ {`anticipado`, `mostrador`}, `estado` contra `estado_pedido`, `pagina >= 1`, `1 <= tamano <= 100` (defecto 20). Sin filtro si no se envían

**Checkpoint**: Fundación lista — las historias pueden comenzar

---

## Fase 3: User Story 1 - Resumen de ventas por periodo (Priority: P1) 🎯 MVP

**Goal**: El administrador consulta, para el periodo seleccionado, ingresos,
número de ventas, ticket promedio, desgloses por tipo y método de pago,
evolución diaria y platillos más vendidos.

**Independent Test**: Registrar ventas anticipadas y de mostrador con
métodos de pago distintos; abrir `GET /api/admin/ventas/resumen` y verificar
que importes y conteos coinciden con los pagos del periodo.

### Tests for User Story 1 ⚠️

> Escribir primero y confirmar que fallan antes de implementar

- [x] T003 [P] [US1] Test unitario en `backend/tests/ventas.service.test.ts` con `pool` simulado (ingresos = suma de pagos no cancelados; conteo; ticket promedio con cero ventas; desgloses por tipo y método; serie diaria con cero en días sin ventas del rango; top 5 platillos; cancelado y no pagado excluidos; rango > 366 días rechazado)
- [x] T004 [P] [US1] Test de permisos en `backend/tests/permisos.ventas.test.ts` (servidor efímero vía `crearApp()` + `firmar()`, sin base): `401` en `/api/admin/ventas/resumen` y `/api/admin/ventas` sin token; `403` con cajero, cocinero y usuario en ambos

### Implementation for User Story 1

- [x] T005 [US1] Implementar `obtenerResumenVentas` en `backend/src/services/ventas.service.ts` (SUM/COUNT con join `pago`–`pedido`–`estado_pedido`; exclusión de `Cancelado`; serie diaria con `DATE(pago.fecha)` rellenada con ceros; top 5 platillos por `pedido_detalle.cantidad`; rango medioabierto)
- [x] T006 [US1] Implementar `backend/src/controllers/ventas.controller.ts` (`resumen`: `autenticar` + `autorizarRol(ROL.ADMINISTRADOR)`, `validar(esquemaConsulta, req.query)`, `envolverAsync`, manejo de 400/403/500 con el formato `{ error: { codigo, mensaje } }` existente)
- [x] T007 [US1] Crear router `backend/src/routes/admin-ventas.routes.ts` (`GET /resumen`) y montarlo en `backend/src/app.ts` bajo `/api/admin/ventas`

**Checkpoint**: US1 funcional y probable de forma independiente

---

## Fase 4: User Story 2 - Historial de ventas con filtros y detalle (Priority: P1)

**Goal**: El administrador revisa la lista paginada de ventas, filtra por
rango, tipo y estado, y abre el detalle de una venta sin perder los
filtros.

**Independent Test**: Con varias ventas registradas, filtrar por tipo y
estado, abrir una venta y verificar que el detalle corresponde y se
conservan filtros y página al cerrarlo.

### Tests for User Story 2 ⚠️

- [x] T008 [P] [US2] Ampliar `backend/tests/ventas.service.test.ts` con `obtenerHistorialVentas` (paginación `LIMIT`/`OFFSET`, orden `pago.fecha DESC, pedido.id DESC`, total de páginas, filtro por tipo y estado, cliente `null` en ventas de mostrador)

### Implementation for User Story 2

- [x] T009 [US2] Implementar `obtenerHistorialVentas` en `backend/src/services/ventas.service.ts` (reutiliza filtros y exclusión de T005; `COUNT` para la paginación; orden descendente)
- [x] T010 [US2] Agregar la acción `historial` en `backend/src/controllers/ventas.controller.ts` y la ruta `GET /` en `backend/src/routes/admin-ventas.routes.ts` (mismos middlewares y validación que T006)
- [x] T011 [US2] Crear `frontend/src/pages/admin/Ventas.tsx` (accesible desde `/admin/ventas`): controles Hoy / 7 días / 30 días / rango personalizado, filtro por tipo y estado, tabla (folio, fecha, cliente, tipo, estado, método, total), paginación, estados de carga, vacío (`EstadoVacio`) y error con opción de reintentar; detalle en modal reutilizando `GET /api/pedidos/:id`; al cerrarlo se conservan rango, filtros y página
- [x] T012 [US2] Registrar la ruta `/admin/ventas` en `frontend/src/routes/AppRouter.tsx`, agregar el enlace "Ventas" (icono de `lucide-react`) a `NAVEGACION.administrador` en `frontend/src/components/layout/LayoutPorRol.tsx` y ampliar `frontend/src/routes/rutas.test.tsx` (administrador ve la ruta; cajero es redirigido fuera)

**Checkpoint**: US1 y US2 funcionan de forma independiente

---

## Fase 5: User Story 3 - Platillos más vendidos y evolución diaria (Priority: P2)

**Goal**: El administrador identifica los platillos más vendidos
(cantidad e ingresos) y la evolución diaria de ventas del periodo.

**Independent Test**: Registrar ventas con varios platillos en días
distintos y verificar que el ranking y la serie diaria coinciden con lo
vendido.

### Implementation for User Story 3

- [x] T013 [US3] Renderizar en `frontend/src/pages/admin/Ventas.tsx` la evolución diaria (línea SVG con los valores diarios cero-llenados) y el ranking de platillos (barras horizontales: cantidad e ingresos); reutilizar la respuesta de `GET /api/admin/ventas/resumen`
- [x] T014 [US3] Responsividad y áreas táctiles ≥ 44 px (rejilla colapsa a una columna en móvil, controles reutilizan `Boton`/`Campo` y `BadgeEstado` del rediseño) en `Ventas.tsx`

**Checkpoint**: El resumen es demostrable por completo en móvil y escritorio

---

## Fase 6: Polish & Cross-Cutting Concerns

- [x] T015 Verificar que `npm run lint` (frontend) y `npm run typecheck` (backend + frontend) pasan; `npm test` en verde en ambos (tests de ventas incluidos)
- [x] T016 Ejecutar la validación de `specs/008-sales-history-metrics/quickstart.md` contra MySQL real (escenarios A–D, incluida autorización de cajero)
- [ ] T017 Marcar la feature como completada en `docs/sprints.md` (tabla y sección del sprint) con la fecha de demo aprobada — pendiente de la demo con la patrocinadora

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Fase 1)**: sin dependencias — llama de inmediato
- **Foundational (Fase 2)**: depende de Setup (no técnicamente; T002 es independiente, pero el orden garantiza validación primero) — BLOQUEA las historias
- **US1 (Fase 3)**: tras Foundational
- **US2 (Fase 4)**: tras Foundational; reutiliza ruta y validación de US1, pero es probable como flujo completo
- **US3 (Fase 5)**: tras US1 (consume la respuesta del resumen) y los componentes de US2 (`Ventas.tsx`)
- **Polish (Fase 6)**: tras completar las historias

### Parallel Opportunities

- Fase 2: T002 es el único bloqueante
- Fase 3: T003 y T004 en paralelo (tests primero)
- Fase 4: T008 mientras T011 (frontend) avanza, T012 depende de T011
- Fase 6: T015 en paralelo con T016

### Notas

- Commit tras cada tarea o grupo lógico, en español
- `[P]` = archivos distintos, sin dependencias
- Verificar que los tests fallan antes de implementar
- `ID` = `id` usado en todo el documento; si cambias uno, actualiza todas las referencias
