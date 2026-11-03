# Implementation Plan: Historial de ventas y métricas

**Branch**: `008-sales-history-metrics` | **Date**: 2026-11-02 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/008-sales-history-metrics/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command; its definition describes the execution workflow.

## Summary

El administrador consulta un periodo para visualizar ingresos, número de ventas, ticket promedio y desglose por tipo y método de pago. El historial de ventas permite filtrar por rango, tipo y estado, y abrir el detalle de cada venta. Se muestran los cinco platillos más vendidos y la evolución diaria de ingresos. Todo el alcance está dentro del esquema existente: `pedido`, `pago`, `pedido_detalle`, `menu_dia`, `platillo`, `estado_pedido`, `usuario`. No hay nuevas tablas ni migraciones.

## Technical Context

**Language/Version**: TypeScript estricto; Node.js LTS + Express (backend); React 19 + TypeScript con Vite (frontend).

**Primary Dependencies**: `mysql2` para SQL directo; `express`, `cors`, `zod` para validación; `react-router-dom` v7; Tailwind CSS + shadcn/ui (componentes de UI existentes).

**Storage**: MySQL (`cafeteria_itsh`). Se añade la migración `migrations/005_idx_pago_fecha.sql` (`CREATE INDEX idx_pago_fecha ON pago(fecha)`) para los rangos por fecha de pago; el resto del esquema se reutiliza.

**Testing**: Vitest. Servicio de ventas con `pool.execute` mockeado (totales, filtros, paginación y llenado de días con cero); permisos con servidor efímero (`crearApp()` + `firmar()`); ampliación de `frontend/src/routes/rutas.test.tsx`.

**Target Platform**: Aplicación web responsiva; navegadores modernos en móvil y escritorio.

**Project Type**: Aplicación web de dos paquetes (`backend/` + `frontend/`). Los cambios son únicamente en `backend/src/services/ventas.service.ts`, `backend/src/routes/admin-ventas.routes.ts` y `frontend/src/pages/admin/Ventas.tsx`.

**Performance Goals**: Consultas ≤ 200ms p95; páginas de resumen < 2 segundos; historial paginado (20 por defecto) para no sobrecargar cliente.

**Constraints**:
- Usar horario local de la cafetería (`YYYY-MM-DD`) para rangos semiabiertos.
- Máximo de 366 días de rango.
- Áreas táctiles ≥ 44 px; controles reutilizan `Boton`, `Tarjeta`, `Campo`.
- Sin cambios de API excepto los dos endpoints admin nuevos.
- Una migración aditiva pequeña (`005_idx_pago_fecha`, índice sobre `pago(fecha)`); sin nuevas dependencias.
- Autorización por rol (`ROL.ADMINISTRADOR`) con la misma infraestructura (`autenticar`, `autorizarRol`).

**Scale/Scope**:
- 1 API: `GET /api/admin/ventas/resumen?desde=&hasta=&tipo=&estado=` y `GET /api/admin/ventas?desde=&hasta=&tipo=&estado=&pagina=&tamano=`.
- 1 página React (`/admin/ventas`).
- 1 servicio en backend (`ventas.service.ts`).
- 1 controlador de ventas (`ventas.controller.ts`).
- 1 nuevo router (`admin-ventas.routes.ts`).
- 1 schema de validación (`ventas.schemas.ts`).
- 1 migración aditiva (`005_idx_pago_fecha.sql`).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Cumplimiento | Evidencia |
|---|---|---|
| I. Aplicación única con rutas protegidas por rol | ✅ | Las rutas nuevas están bajo `/api/admin/ventas` con `autenticar` + `autorizarRol(ROL.ADMINISTRADOR)`. |
| II. TypeScript estricto y arquitectura simple | ✅ | Backend sigue arquitectura existente; solo se agrega un servicio nuevo y un controlador. El frontend reutiliza componentes UI existentes. |
| III. Seguridad y manejo de credenciales | ✅ | Reutiliza `JWT`, `autenticar`, `autorizarRol` existentes; no se almacenan credenciales nuevas. Las contraseñas siguen usando hash. |
| IV. Flujo de pedidos con estados y anticipación | ✅ | No se modifican estados de pedido ni lógica de anticipación; solo se filtran por `estado != 'Cancelado'`. |
| V. Calidad verificable con pruebas | ✅ | Patrón de tests de servicios; protección de permisos; pruebas de UI en frontend. |

**Resultado**: PASA sin violaciones. No se requiere Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/008-sales-history-metrics/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
│   └── ventas-api.md
├── checklists/
│   └── requirements.md
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
backend/
├── src/
│   ├── services/
│   │   ├── ventas.service.ts        # Nuevo: resumen y lista de ventas
│   │   └── pedidos.service.ts       # existente, obtenerPedidoPorId para detalle
│   ├── routes/
│   │   ├── admin-ventas.routes.ts  # Nuevo: /api/admin/ventas/resumen y /api/admin/ventas
│   │   └── pedidos.routes.ts       # existente, para /api/pedidos/:id
│   ├── controllers/
│   │   └── ventas.controller.ts    # Nuevo: acciones resumen e historial
│   ├── schemas/
│   │   └── ventas.schemas.ts       # Nuevo: validación req.query
│   ├── app.ts                      # monta /api/admin/ventas
│   └── utils/ (existente)          # validar, errores

frontend/
├── src/
│   ├── pages/
│   │   └── admin/
│   │       └── Ventas.tsx           # Nuevo: vista del historial
│   ├── routes/
│   │   └── AppRouter.tsx            # registra /admin/ventas
│   ├── components/
│   │   └── layout/LayoutPorRol.tsx  # enlace Ventas en el drawer del admin
│   └── lib/ (existente)             # api, sesion, useSesion
└── package.json

migrations/
└── 005_idx_pago_fecha.sql           # índice CREATE INDEX idx_pago_fecha ON pago(fecha)
```

**Structure Decision**: Las modificaciones respetan el modelo existente de servicios (`service -> controller -> route`). Se crea un router admin paralelo a otros routers (`caja`, `cocina`). El frontend sigue el patrón `pages/admin/<Feature>`.

## Complexity Tracking

> Sin violaciones de la constitución; no aplica.
