# Implementation Plan: Historial de ventas y métricas

**Branch**: `008-sales-history-metrics` | **Date**: 2026-11-02 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/008-sales-history-metrics/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command; its definition describes the execution workflow.

## Summary

El administrador consulta un periodo para visualizar ingresos, número de ventas, ticket promedio y desglose por tipo y método de pago. El historial de ventas permite filtrar por rango, tipo y estado, y abrir el detalle de cada venta. Se muestran los cinco platillos más vendidos y la evolución diaria de ingresos. Todo el alcance está dentro del esquema existente: `pedido`, `pago`, `pedido_detalle`, `menu_dia`, `platillo`, `estado_pedido`, `usuario`. No hay nuevas tablas ni migraciones.

## Technical Context

**Language/Version**: TypeScript estricto; Node.js LTS + Express (backend); React 19 + TypeScript con Vite (frontend).

**Primary Dependencies**: `mysql2` para SQL directo; `express`, `cors`, `zod` para validación; `react-router-dom` v7; Tailwind CSS + shadcn/ui (componentes de UI existentes).

**Storage**: MySQL (`cafeteria_itsh`). Se reutilizan índices existentes (`idx_pago_fecha` no existe actualmente; se puede agregar si es necesario para mayor rendimiento).

**Testing**: Vitest + Testing Library. Pruebas de servicio con `pool.execute` mockeado para totales, filtros, paginación y llenado de días; pruebas de permisos con servidor efímero (`crearApp()` + `firmar()`); pruebas de página con `fetch` mockeado.

**Target Platform**: Aplicación web responsiva; navegadores modernos en móvil y escritorio.

**Project Type**: Aplicación web de dos paquetes (`backend/` + `frontend/`). Los cambios son únicamente en `backend/src/services/ventas.service.ts`, `backend/src/routes/admin-ventas.routes.ts` y `frontend/src/pages/admin/Ventas.tsx`.

**Performance Goals**: Consultas ≤ 200ms p95; páginas de resumen < 2 segundos; historial paginado (20 por defecto) para no sobrecargar cliente.

**Constraints**:
- Usar horario local de la cafetería (`YYYY-MM-DD`) para rangos semiabiertos.
- Máximo de 366 días de rango.
- Áreas táctiles ≥ 44 px; controles reutilizan `Boton`, `Tarjeta`, `Campo`.
- Sin cambios de API excepto los dos endpoints admin nuevos.
- Sin migraciones ni nuevas dependencias.
- Autorización por rol (`ROL.ADMINISTRADOR`) con la misma infraestructura (`autenticar`, `autorizarRol`).

**Scale/Scope**:
- 1 API: `GET /api/admin/ventas/resumen?desde=&hasta=` y `GET /api/admin/ventas?desde=&hasta=&tipo=&estado=&pagina=&tamano=`.
- 1 página React (`/admin/ventas`).
- 1 servicio en backend (`ventas.service.ts`).
- 1 nuevo router (`admin-ventas.routes.ts`).
- 1 schema de validación (`ventas.schema.ts`).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Cumplimiento | Evidencia |
|---|---|---|
| I. Aplicación única con rutas protegidas por rol | ✅ | Las rutas nuevas están bajo `/api/admin/ventas` con `autenticar` + `autorizarRol(ROL.ADMINISTRADOR)`. |
| II. TypeScript estricto y arquitectura simple | ✅ | Backend sigue arquitectura existente; solo se agregan dos servicios nuevos. El frontend reutiliza componentes UI existentes. |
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
│   │   └── pedidos/ (reutilizado)    # obtenerPedidoPorId para detalle
│   ├── routes/
│   │   ├── admin-ventas.routes.ts  # Nuevo: /api/admin/ventas/*
│   │   └── pedidos.routes.ts       # existente, para /api/pedidos/:id
│   ├── schemas/
│   │   └── ventas.schema.ts        # Nuevo: validación req.query
│   └── utils/ (existente)          # validar, errores

frontend/
├── src/
│   ├── pages/
│   │   └── admin/
│   │       └── Ventas.tsx           # Nuevo: vista del historial
│   └── lib/ (existente)             # api, sesion, useSesion
└── package.json
```

**Structure Decision**: Las modificaciones respetan el modelo existente de servicios (`service -> controller -> route`). Se crea un router admin paralelo a otros routers (`caja`, `cocina`). El frontend sigue el patrón `pages/admin/<Feature>`.

## Complexity Tracking

> Sin violaciones de la constitución; no aplica.
