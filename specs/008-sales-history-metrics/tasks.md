# Tasks: Historial de ventas y métricas

## Formato: `[ID] [P?] [Story] Descripción`

- **[P]**: Puede ejecutarse en paralelo (archivos distintos, sin dependencias)
- **[Story]**: Historia a la que pertenece (US1, US2, US3)
- Rutas de archivo exactas en cada tarea

## Convención de rutas
- Backend: `backend/src/` (servicios, rutas, esquemas, controladores)
- Pruebas: `backend/tests/**/*.test.ts`
- Frontend: `frontend/src/`

## Fase 1: Setup (Inicio básico)

- [ ] T001 Crear estructura de proyecto según plan.md

## Fase 2: Foundation (Prerequisitos bloqueantes)

- [ ] T002 Instalar dependencias del backend (`mysql2`, `express`, `cors`, `zod`)
- [ ] T003 Instalar dependencias del frontend (`react`, `react-dom`, `react-router-dom`, `@fontsource/plus-jakarta-sans`, `@fontsource/inter`)
- [ ] T004 Configurar base de datos (ver migraciones) y entorno
- [ ] T005 [P] Implementar autenticación (`src/middlewares/autenticar.ts`) y autorización (`src/middlewares/autorizarRol.ts`)
- [ ] T006 [P] Configurar router principal (`src/app.ts`) con rutas admin protegidas
- [ ] T007 [P] Crear tabla `idx_pago_fecha` (índice para rango de fechas)

## Fase 3: User Story 1 - Resumen de ventas por periodo (Priority: P1)

- [ ] T008 [P] [US1] Crear esquema de validación (`src/schemas/ventas.schemas.ts`) para `desde`, `hasta`, `tipo`, `estado`, `pagina`, `tamano`
- [ ] T009 [US1] Implementar servicio (`src/services/ventas.service.ts`) con:
   - `obtenerResumenVentas(desde, hasta, tipo?, estado?)`
   - `obtenerHistorialVentas(desde, hasta, tipo?, estado?, pagina?, tamano?)`
   - Filtros: rango semiabierto, excluir cancelados, max 366 días
   - Agregaciones: ingresos, conteo, ticket promedio, desglose tipo, desglose método, serie diaria, top 5 platillos
   - Paginación: `LIMIT`/`OFFSET`, orden por `pago.fecha DESC`, `pedido.id DESC`
- [ ] T010 [US1] Implementar controlador (`src/controllers/ventas.controller.ts`) con:
   - `resumen` (autorización administrador, validación, servicio)
   - `historial` (autorización administrador, validación, servicio)
   - Manejo de errores (400/403/500)
- [ ] T011 [US1] Montar router (`src/routes/admin-ventas.routes.ts`) en `app.ts`

## Fase 4: User Story 2 - Historial de ventas con filtros y detalle (Priority: P1)

- [ ] T012 [P] [US2] Crear vista (`frontend/src/pages/admin/Ventas.tsx`) con:
   - Controles: rango, tipo, estado, búsqueda
   - Tabla: folio, cliente, tipo, estado, método de pago, total
   - Paginación, loading, error handling
   - Modal de detalle reutilizando `GET /api/pedidos/:id`
   - Persistencia de filtros entre vistas

## Fase 5: User Story 3 - Platillos más vendidos y evolución diaria (Priority: P2)

- [ ] T013 [P] [US2] Crear UI para gráfico de evolución diaria (SVG/lines) y ranking de platillos (barras)
- [ ] T014 [US3] Integrar datos de evolución diaria del servicio (`ventas.service.evolucionDiaria`)
- [ ] T015 [US3] Integrar datos de top platillos del servicio (`ventas.service.topPlatillos`)
- [ ] T016 [US3] Agregar responsividad y controles táctiles (≥44px)

## Fase 6: Polish & Cross-Cutting Concerns

- [ ] T017 [P] Ejecutar `npm run lint` en `frontend/` y `npm run typecheck` en `backend/`
- [ ] T018 [P] Ejecutar `npm test` en `backend/` (sin MySQL) y `frontend/`
- [ ] T019 [P] Agregar tests unitarios (si aplica) en `tests/unit/`
- [ ] T020 [P] Validar quickstart.md con docs/sprints.md
- [ ] T021 [P] Corregir warnings de LF -> CRLF

## Dependencias & Orden de Ejecución

### Dependencies Phase
- **Setup (Phase 1)**: sin dependencias → puede empezar inmediatamente
- **Foundation (Phase 2)**: depende de Setup → BLOQUEA todas las historias de usuario
- **User Stories (Phase 3-5)**: dependen de Foundational → pueden empezar paralelamente si hay staff
- **Polish (Phase 6)**: depende de todas las historias completadas

### User Story Dependencies
- **User Story 1 (P1)**: Puede empezar tras Foundational → no depende de otras historias
- **User Story 2 (P1)**: Puede empezar tras Foundational → puede integrarse con US1 pero es independiente
- **User Story 3 (P2)**: Puede empezar tras Foundational → puede integrarse con US1/US2 pero es independiente

### Within Each User Story
- Tests primero (si existen) → fallan antes de implementación
- Models antes de services
- Services antes de endpoints
- Core implementation antes de integración

### Oportunidades Paralelas
- Todas las tareas de Setup con [P] pueden ejecutarse en paralelo
- Todas las tareas de Foundation con [P] pueden ejecutarse en paralelo
- Tras Foundation, las tres historias de usuario pueden empezar paralelamente
- Tests dentro de cada historia con [P] pueden ejecutarse en paralelo
- Models dentro de cada historia con [P] pueden ejecutarse en paralelo
- Historias diferentes pueden ser trabajadas en paralelo por diferentes desarrolladores

## Estrategia de Implementación

### MVP First (Solo User Story 1)
1. Complete Setup (Phase 1)
2. Complete Foundation (Phase 2)
3. Complete User Story 1 (Phase 3)
4. **STOP and VALIDATE** → Test User Story 1 → Deploy/Demo (MVP!)

### Incremental Delivery
1. Complete Setup + Foundation → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo
3. Add User Story 2 → Test independently → Deploy/Demo
4. Add User Story 3 → Test independently → Deploy/Demo

### Parallel Team Strategy
Con multiple desarrolladores:

1. Team completa Setup + Foundation juntos
2. Una vez Foundation completada:
   - Dev A: User Story 1
   - Dev B: User Story 2
   - Dev C: User Story 3
3. Historias completadas e integradas independientemente

## Notes

- [P] = diferentes archivos, sin dependencias
- [Story] = mapea la tarea a la user story específica para trazabilidad
- Cada user story debe ser independientemente completable y testable
- Verificar que tests fallen antes de implementar
- Commit tras cada tarea o grupo lógico
- Detenerse en checkpoints para validar story independientemente
- Evitar: tareas vagas, mismos archivos, dependencias cruzadas que rompan independencia
