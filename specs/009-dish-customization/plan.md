# Implementation Plan: Personalización de platillos

**Branch**: `009-dish-customization` | **Date**: 2026-11-17 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/009-dish-customization/spec.md`

## Summary

El administrador configura grupos de opciones por platillo y el cliente elige opciones y
una nota libre al agregar una línea al carrito, tanto en pedidos anticipados como en
mostrador. La v1 no cobra extras: `precio_extra` se reserva en la base y siempre vale
cero. Cada línea guarda un snapshot de las opciones para que cocina, el cliente y el
administrador vean exactamente lo pedido aunque la configuración cambie después.

La implementación es aditiva: una migración nueva (`006`), un servicio de opciones, la
extensión de los servicios de menú, pedidos y mostrador, y componentes reutilizables de
personalización en el frontend. No se agregan dependencias ni se cambia el flujo de
pagos, estados o notificaciones.

## Technical Context

**Language/Version**: TypeScript estricto; Node.js LTS + Express (backend); React 19 + TypeScript con Vite (frontend).

**Primary Dependencies**: `mysql2` para SQL directo; `express`, `cors`, `zod` para validación; `react-router-dom` v7; Tailwind CSS + componentes UI existentes (`Boton`, `Campo`, `Tarjeta`, `EstadoVacio`).

**Storage**: MySQL (`cafeteria_itsh`). Migración aditiva `migrations/006_personalizacion_platillos.sql`:
- columna `pedido_detalle.nota VARCHAR(200) NULL`;
- tabla `platillo_opcion_grupo`;
- tabla `platillo_opcion`;
- tabla `pedido_detalle_opcion` (snapshot histórico).
No se modifican tablas existentes salvo la columna `nota`; no se migran datos.

**Testing**: Vitest. Servicios con `pool.execute` mockeado; permisos con servidor efímero (`crearApp()` + `firmar()`); pruebas de frontend con jsdom y `src/configuracionPruebas.ts`. Se amplían `pedidos.service.test.ts`, `mostrador.service.test.ts`, `cocina.service.test.ts`, `menu.consulta.test.ts` y se crean pruebas de opciones, carrito y componentes.

**Target Platform**: Aplicación web responsiva; navegadores modernos en móvil y escritorio.

**Project Type**: Aplicación web de dos paquetes (`backend/` + `frontend/`).

**Performance Goals**: La consulta del menú con opciones debe responder en < 300 ms p95 en el volumen de una cafetería escolar; la personalización no debe agregar más de una consulta por platillo al crear el pedido.

**Constraints**:
- Sin nuevas dependencias.
- Sin costo extra visible en la v1; `precio_extra` siempre cero y no editable desde la UI.
- Las opciones se configuran por platillo, no por `menu_dia`.
- La creación de pedidos debe seguir siendo idempotente y validar disponibilidad.
- El backend debe revalidar todo lo que el frontend muestra; nunca confiar en el cliente.
- Las rutas de administración usan `autenticar` + `autorizarRol(ROL.ADMINISTRADOR)`.
- Áreas táctiles ≥ 44 px y componentes existentes; no se introduce una librería de UI nueva.
- El snapshot histórico no debe depender de que la opción siga existiendo.

**Scale/Scope**:
- 1 migración aditiva (`006`).
- 2 endpoints admin nuevos: `GET/PUT /api/admin/platillos/:id/opciones`.
- 1 servicio backend nuevo (`opciones.service.ts`) y 1 controlador (`opciones.controller.ts`).
- Extensión de `menu.service.ts`, `pedidos.service.ts`, `mostrador.service.ts` y `cocina.service.ts`.
- 2 componentes frontend nuevos reutilizables (`ModalPersonalizar`, `EditorOpciones`).
- Cambios en `Platillos.tsx`, `Menu.tsx`, `ConfirmarPedido.tsx`, `Caja.tsx`, `Cocina.tsx`, `MisPedidos.tsx` y `Ventas.tsx`.
- Sin cambios en pagos, estados, notificaciones ni historial de ventas salvo mostrar la personalización.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Cumplimiento | Evidencia |
|---|---|---|
| I. Aplicación única con rutas protegidas por rol | ✅ | La administración de opciones vive bajo `/api/admin/platillos/:id/opciones` con `autenticar` + `autorizarRol(ROL.ADMINISTRADOR)`. |
| II. TypeScript estricto y arquitectura simple | ✅ | Se sigue `routes → controllers → services`; el frontend reutiliza componentes y el patrón de páginas existente. |
| III. Seguridad y manejo de credenciales | ✅ | No se agregan secretos ni credenciales; se reutiliza JWT y los middlewares actuales. |
| IV. Flujo de pedidos con estados y anticipación | ✅ | No se alteran estados, transiciones, pagos ni la regla de 10 minutos; solo se agrega metadata a la línea. |
| V. Calidad verificable con pruebas | ✅ | Tests primero en servicios, permisos, carrito y componentes; `quickstart.md` con validación real. |

**Resultado**: PASA sin violaciones. No se requiere Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/009-dish-customization/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── personalizacion-api.md
├── checklists/
│   └── requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
backend/
├── src/
│   ├── schemas/
│   │   ├── opciones.schemas.ts          # Nuevo: grupos, opciones y payload de línea
│   │   ├── pedidos.schemas.ts           # Extender: opciones y nota por línea
│   │   └── mostrador.schemas.ts         # Extender: opciones y nota por línea
│   ├── services/
│   │   ├── opciones.service.ts          # Nuevo: CRUD admin, validación y snapshots
│   │   ├── menu.service.ts              # Extender: opciones activas en menú público
│   │   ├── pedidos.service.ts           # Extender: validación, detalle y snapshot
│   │   ├── mostrador.service.ts         # Extender: reutiliza el helper de detalle
│   │   └── cocina.service.ts            # Extender: opciones y nota en el KDS
│   ├── controllers/
│   │   └── opciones.controller.ts       # Nuevo: GET/PUT de configuración
│   └── routes/
│       └── platillos.routes.ts          # Extender: /:id/opciones
├── tests/
│   ├── opciones.service.test.ts         # Nuevo
│   ├── permisos.opciones.test.ts        # Nuevo
│   ├── pedidos.personalizacion.test.ts  # Nuevo
│   ├── pedidos.service.test.ts          # Extender
│   ├── mostrador.service.test.ts        # Extender
│   ├── cocina.service.test.ts           # Extender
│   └── menu.consulta.test.ts            # Extender
└── package.json

frontend/
├── src/
│   ├── components/
│   │   ├── menu/
│   │   │   ├── ModalPersonalizar.tsx    # Nuevo: selector reutilizable
│   │   │   └── TarjetaPlatillo.tsx      # Extender: acción Personalizar
│   │   └── platillos/
│   │       └── EditorOpciones.tsx       # Nuevo: grupos y opciones del admin
│   ├── lib/
│   │   ├── carrito.ts                   # Extender: línea con opciones, nota y clave
│   │   └── carrito.test.ts              # Nuevo o ampliado
│   ├── pages/
│   │   ├── admin/Platillos.tsx          # Extender: abrir EditorOpciones
│   │   ├── admin/Ventas.tsx             # Extender: mostrar personalización
│   │   ├── clientes/Menu.tsx            # Extender: abrir ModalPersonalizar
│   │   ├── clientes/ConfirmarPedido.tsx # Extender: mostrar y enviar personalización
│   │   ├── clientes/MisPedidos.tsx      # Extender: mostrar personalización
│   │   ├── caja/Caja.tsx                # Extender: captura personalizada
│   │   └── cocina/Cocina.tsx            # Extender: mostrar personalización
│   └── routes/rutas.test.tsx            # Extender si cambia navegación
└── package.json

migrations/
└── 006_personalizacion_platillos.sql    # Nuevo
```

**Structure Decision**: Se mantiene la arquitectura existente de servicios y controladores. La configuración de opciones se agrupa en un servicio propio para no mezclar el catálogo con la lógica de pedidos. El frontend usa un modal reutilizable para que menú y caja compartan la misma experiencia.

## Phase 0: Research

Ver `research.md`. Decisiones principales:

1. Las opciones pertenecen al platillo, no al menú del día.
2. La configuración se reemplaza completa en una transacción.
3. El pedido guarda un snapshot de nombres y precio extra.
4. La v1 no cobra extras; `precio_extra` queda reservado.
5. La identidad de línea incluye platillo + opciones + nota.
6. Los grupos soportan selección única o múltiple y obligatoriedad.
7. La nota libre tiene máximo 200 caracteres.
8. El modal de personalización es compartido entre menú y caja.

## Phase 1: Design

Ver `data-model.md` y `contracts/personalizacion-api.md`.

### Reglas de validación centrales

- Un grupo activo debe tener al menos una opción activa.
- Los nombres de grupo son únicos por platillo; los nombres de opción son únicos por grupo.
- Una opción debe pertenecer al platillo de la línea.
- Un grupo obligatorio exige al menos una opción seleccionada.
- Un grupo de selección única acepta como máximo una opción.
- No se permiten IDs de opción repetidos en una misma línea.
- La nota se recorta y no puede superar 200 caracteres.
- Dos líneas con el mismo `menu_dia_id`, las mismas opciones y la misma nota son duplicadas.
- El precio unitario se calcula con `menu_dia.precio + suma(precio_extra)`; en la v1 los extras son cero.

### Orden de implementación

1. Migración y documentación de migraciones.
2. Schemas y servicio de opciones.
3. Endpoints admin y editor del administrador.
4. Menú público con opciones.
5. Carrito y modal de personalización del cliente.
6. Validación y snapshot en pedidos anticipados y de mostrador.
7. Visualización en cocina, detalle y ventas.
8. Pruebas de regresión, lint, typecheck y quickstart.

## Complexity Tracking

> Sin violaciones de la constitución; no aplica.
