# Tasks: Historial de ventas y métricas

## Formato: `[ID] [P?] [Story] Descripción`
- **[P]**: Puede ejecutarse en paralelo (archivos distintos, sin dependencias)
- **[Story]**: Historia a la que pertenece (US1-US3)
- Rutas de archivo exactas en cada tarea

## Convención de rutas
- Backend: `backend/src/` (servicios, rutas, esquemas, controladores)
- Pruebas: `backend/tests/**/*.test.ts`
- Frontend: `frontend/src/`

## Fase 1: Setup (Inicio básico)

### Fase 2: Foundation (Prerequisitos bloqueantes)

### Fase 3: User Story 1 - Resumen de ventas por periodo (Priority: P1)

## Phase 1: Setup

- [ ] **AGREGAR** el nA�mero mInimo de hashes al commit de todos los cambios de esta feature

## Phase 2: Foundation

- [ ] **F002** [P] [US1] - Crear el nuevo `router` admin (`backend/src/routes/admin-ventas.routes.ts`)
   - Rutas protegidas con `autenticar`, `autorizarRol(ROL.ADMINISTRADOR)`
   - Agrega `GET /api/admin/ventas/resumen` y `GET /api/admin/ventas`
   - Monta en `app.ts` con prefijo `/api/admin/ventas`
   - Edita `src/routes/admin-ventas.routes.ts`
   - Edita `backend/src/app.ts`

- [ ] **F003** [P] [US1] - Crear validaciA3n (`backend/src/schemas/ventas.schemas.ts`)
   - ValidaciA3n de fecha (`YYYY-MM-DD`), rangos, tipos, estados
   - Uso de `zod` con mensajes claros; aplica `validar()` en controladores
   - Edita `backend/src/schemas/ventas.schemas.ts`

- [ ] **F004** [P] [US1] - Implementar servicio (`backend/src/services/ventas.service.ts`)
   - `obtenerResumenVentas(desde, hasta, tipo?, estado?)`
   - `obtenerHistorialVentas(desde, hasta, tipo?, estado?, pagina?, tamano?)`
   - SQL con joins a `pedido`, `pago`, `estado_pedido`, `platillo` (sin cancelados)
   - Manejo de rango medioabierto, serie diaria con ceros, paginacion
   - Edita `backend/src/services/ventas.service.ts`

- [ ] **F005** [P] [US1] - Implementar controlador (`backend/src/controllers/ventas.controller.ts`)
   - Wrapper con `errorValidacion`, `errorProhibido` usando la nueva validaciA3n
   - Respuestas formateadas como JSON (formato de error existente)
   - Edita `backend/src/controllers/ventas.controller.ts`

- [ ] **F006** [P] [US1] - Integrar el router con la app

## Phase 3: User Story 1 - Resumen de ventas por periodo (Priority: P1)

### Tests para la historia de usuario 1

- [ ] **[US1]** **TEST_V001** - Prueba unitaria del servicio: `ventas.service.obtenerResumenVentas` con `pool.execute` mockeado para ingresos, conteo, desglose, serie diaria, top 5
- [ ] **[US1]** **TEST_V002** - Prueba unitaria del servicio: `obtenerHistorialVentas` con paginacion, filtros, ordenamiento
- [ ] **[US1]** **TEST_V003** - Prueba de controlador: `resumen` con autorizaciA3n (requiere token, admin solo)
- [ ] **[US1]** **TEST_V004** - Prueba de controlador: `historial` con autorizaciA3n y validaciA3n de rango
- [ ] **[US1]** **TEST_V005** - Prueba de endpoint: `resumen` con sin ventas (ceros) y rango por defecto (�ltimos 7 dA�as)

### ImplementaciA3n para la historia de usuario 1

- [ ] **[US1]** **T001** - Redactar `plans/008-sales-history-metrics/tasks.md` completo con todas las tareas

## Phase 4: User Story 2 - Historial de ventas con filtros y detalle (Priority: P1)

### Implementation for User Story 2

- [ ] **[US2]** - Implementar UI para visor de ventas (`frontend/src/pages/admin/Ventas.tsx`)

## Phase 5: User Story 3 - Platillos mA�s vendidos y evoluciA3n diaria (Priority: P2)

### Implementation for User Story 3

- [ ] **[US3]** - Agregar componentes para evoluciA3n diaria (grÃ¡fico de lÃ�neas, barras horizontales para top 5) reutilizando componentes de UI existentes
- [ ] **[US3]** - Agregar lista de platillos mÃ¡s vendidos con cantidad e ingresos, usar datos del servicio

## Phase 6: User Story 3 - Resumen de ventas y mÃ©tricas para administradores (Priority: P3)

### Implementation for User Story 3

- [ ] **[US3]** - Agregar el componente de resumen que muestra ingresos totales, nÃºmero de ventas, ticket promedio y los datos agregados desglosados

## Phase 7: Polish & Cross-Cutting Concerns

- [ ] - Ejecutar `npm run lint` en `frontend/` y `npm run typecheck` en `backend/`
- [ ] - Ejecutar `npm test` en `backend/` y `frontend/` para asegurar que todas las pruebas pasan
- [ ] - Probar endpoints con datos reales de la base de datos, verificando que el resumen y el historial se muestren correctamente
- [ ] - Verificar que el componente de Ventas UI sea responsivo y tenga controles tÃ¡ctiles mayores o iguales a 44px
- [ ] - Verificar que el control de autorizaciÃ³n para el rol de administrador funcione y deniega el acceso a otros roles

## Dependencies & Execution Order

### Phase Dependencies
- **Setup (Phase 1)**: sin dependencias
- **Foundation (Phase 2)**: depende de Setup
- **User Story 1 (P1)**: tras Foundation
- **User Story 2 (P1)**: tras Fundation
- **User Story 3 (P2)**: tras Foundation

### Within Each User Story

### Parallel Opportunities

## Implementation Strategy

## Notes

**Additional considerations**:
- Usar fechas locales en la base de datos (`CURRENT_DATE()`)
- No cambiar el esquema de la base de datos, solo usar el existente
- Mantener los controles de autorizaciÃ³n consistentes
- Usar componentes UI existentes cuando sea posible
- Asegurar todas las definiciones de typing con TypeScript estricto
- Probar con `vi.mock('../src/config/db.js', () => ({ pool: { execute: vi.fn() } }))` para tests unitarios
- Asegurar que todos los tests de integracion puedan ejecutarse sin una base de datos real (usar un servidor efimero)
