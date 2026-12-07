# Roadmap de Sprints — Sistema de Pedidos Anticipados Cafetería ITSH

**Creado**: 2026-10-11
**Spec maestra**: `specs/001-advance-order-system/spec.md`
**Duración**: 5 sprints × 2 semanas (10 semanas)

Cada sprint es una feature independiente de speckit con su propio directorio
`specs/00N-*/`. La spec maestra (001) define el producto completo; cada spec de
sprint es un subconjunto trazable de ella (historias, FRs y criterios).

## Ciclo speckit por sprint

1. Arrancar la feature del sprint: trabajar sobre `specs/00N-*/spec.md`.
2. Generar el plan: `/speckit.plan` → `plan.md` (+ research, data-model,
   contracts) y **revisarlo** antes de continuar.
3. Generar tareas: `/speckit.tasks` → `tasks.md`.
4. Implementar siguiendo `tasks.md`, con commits pequeños y tests (Vitest).
5. **Demo del sprint**: validar los criterios de aceptación con la patrocinadora.
6. Actualizar este documento marcando el sprint como completado.

## Vista general

| Sprint | Semanas (est.) | Feature speckit | Historias de 001 | Demo del sprint | Estado |
|---|---|---|---|---|---|
| 1 | 1–2 (2026-10-13 → 10-26) | `specs/002-foundation-auth/` | US1 + US8 | Login por rol y rutas protegidas | Completado (2026-10-13) |
| 2 | 3–4 (2026-10-27 → 11-09) | `specs/003-menu-management/` | US2 + US3 | Admin publica el menú; alumno lo consulta en el móvil | Completado (2026-10-14) |
| 3 | 5–6 (2026-11-10 → 11-23) | `specs/004-advance-orders-payment/` | US4 | Flujo alumno: menú → pedido → pago anticipado | Completado (2026-10-14) |
| 4 | 7–8 (2026-11-24 → 12-07) | `specs/005-counter-kitchen/` | US5 + US6 | Cajero captura mostrador; cocina procesa en pantalla | Completado (2026-10-14) |
| 5 | 9–10 (2026-12-08 → 12-21) | `specs/006-order-tracking-notifications/` | US7 + pulido | Notificación de pedido listo + demo completa | Completado (2026-10-14) |
| 6 | Post-MVP (2026-11-16) | `specs/008-sales-history-metrics/` | US9 | Historial de ventas y métricas | Completado (2026-11-16) |
| 7 | Post-MVP (2026-11-17) | `specs/009-dish-customization/` | US10 | Personalización de platillos | Completado (2026-11-30) |
| 8 | Post-MVP (2026-12-06) | `specs/010-dish-images/` | US11 | Imágenes de platillos en menú, caja y admin | Completado (2026-12-06) |

> Las fechas son estimadas; se ajustan al calendario real del plantel.
>
> La columna "Historias de 001" usa la numeración de la spec maestra
> `specs/001-pedidos-anticipados-cafeteria/spec.md` (referencia autoritativa).
> Una versión anterior de esta tabla usaba otra numeración heredada; las specs
> de sprint 002 y posteriores documentan el mapeo.

---

## Sprint 1 — Fundamentos y autenticación

**Feature**: `specs/002-foundation-auth/`

**Objetivo**: base técnica y de seguridad: base de datos, login con JWT, y el
esqueleto del frontend (app única con rutas por rol).

**Entra**:
- Framework de migraciones y esquema inicial de `usuarios` y `roles` en PostgreSQL.
- Backend: `POST /api/auth/login`, `POST /api/auth/register` (solo clientes),
  JWT + bcrypt, middleware de autorización por rol.
- Seed de cuentas operativas iniciales (admin, cajero, cocinero).
- Frontend: scaffold Vite + React + TS, Tailwind + shadcn/ui, React Router con
  `/login`, `/admin`, `/caja`, `/cocina`, `/menu`, `/mis-pedidos` protegidas.
- Pantalla de login y layouts por rol.
- Gestión de usuarios operativos (US6): el administrador crea, edita y
  deshabilita cajeros y cocineros desde `/admin`.

**No entra**: menú, pedidos, pagos y notificaciones. El registro de clientes
(alumno/docente) sí entra.

**Criterios de aceptación**:
- Credenciales válidas de cada rol redirigen a su ruta; inválidas muestran
  mensaje claro sin revelar si la cuenta existe.
- Acceder a una ruta sin sesión redirige a `/login`; con otro rol, se deniega.
- Las contraseñas nunca viajan ni se almacenan en texto plano.
- `npm test` y `npm run typecheck` en verde (backend y frontend).

**Estado**: completado — validación del `quickstart.md` ejecutada (25/25
escenarios de API en verde) y demo aprobada por la patrocinadora el
2026-10-13.

---

## Sprint 2 — Gestión de menú y consulta de menú

**Feature**: `specs/003-menu-management/`

**Objetivo**: el admin publica el menú del día y los alumnos/docentes lo
consultan.

**Entra**:
- Sin migraciones nuevas: el esquema del Sprint 1 ya crea las tablas
  `platillo` y `menu_dia` (con su restricción de fecha + platillo).
- Backend CRUD: platillos, menú del día, especiales, precios, disponibilidad.
- Frontend admin (`/admin`): gestión de platillos y menú del día.
- Frontend clientes (`/menu`): consulta del menú con precios, disponibilidad y
  especiales del día.

**No entra**: pedidos, carrito, pagos.

**Criterios de aceptación**:
- Un platillo marcado no disponible aparece identificado como tal y no se puede
  seleccionar para pedir.
- Los cambios de precio/disponibilidad se reflejan de inmediato en `/menu`.
- El menú se consulta sin esperas perceptibles en horario de receso (móvil).

**Estado**: completado — tareas T001–T022 completadas, 52 pruebas
de backend y 3 de frontend en verde, lint y typecheck en verde, validación
del `quickstart.md` ejecutada (20/20 comprobaciones de API en verde,
2026-10-13) y demo aprobada por la patrocinadora el 2026-10-14.

---

## Sprint 3 — Pedido anticipado y pago

**Feature**: `specs/004-advance-orders-payment/`

**Objetivo**: el alumno/docente completa el pedido anticipado con pago; nacen
los estados de pedido.

**Entra**:
- Migraciones: `pedidos`, `detalle_pedidos`, `pagos`; estados `Pendiente` y
  `Pagado`.
- Backend: creación de pedido anticipado (validación de 10 minutos, platillos
  disponibles, total), integración de pago externo (sin datos de tarjeta),
  detalle del pedido creado.
- Frontend clientes: carrito/confirmación, flujo de pago, confirmación con
  folio y estado del pedido.

**No entra**: listado completo de "mis pedidos" con seguimiento en vivo (sprint
5), mostrador, cocina.

**Criterios de aceptación**:
- No se admite un pedido con menos de 10 minutos de anticipación (mensaje claro).
- Un pedido sin pago confirmado no pasa a `Pagado`.
- El pedido registrado se envía a cocina en estado `Pagado`.

**Estado**: completado — tareas T001–T018 completadas, 80 pruebas de backend
y 5 de frontend en verde, lint y typecheck en verde, validación del
`quickstart.md` ejecutada contra MySQL real y demo aprobada por la
patrocinadora el 2026-10-14.

---

## Sprint 4 — Mostrador (cajero) y cocina

**Feature**: `specs/005-counter-kitchen/`

**Objetivo**: operación interna: captura de mostrador y pantalla de cocina con
todos los estados operativos.

**Entra**:
- Migraciones: extensión de estados (`En preparación`, `Listo`, `Entregado`,
  `Cancelado`) y flujo de transiciones.
- Backend: pedidos de mostrador (captura + cobro), transiciones de estado con
  validación del flujo, lista de pedidos para cocina.
- Frontend cajero (`/caja`): captura rápida de pedidos presenciales y cobro.
- Frontend cocina (`/cocina`): KDS con pedidos entrantes (anticipados y de
  mostrador), orden de preparación, botones "Iniciar preparación" y "Marcar
  listo", actualización sin recarga manual.

**No entra**: notificaciones a clientes, listado "mis pedidos".

**Criterios de aceptación**:
- Cajero y pedidos anticipados operan a la vez sin interferirse.
- Cocina ve ambos orígenes en una sola pantalla, ordenados por llegada.
- Transiciones inválidas (saltos de estado, cambiar Entregado/Cancelado) se
  rechazan.

**Estado**: completado — tareas T001–T021 completadas, 112 pruebas de backend
y 8 de frontend en verde, lint y typecheck en verde, validación de API del
`quickstart.md` ejecutada contra MySQL real (escenarios de interfaz validados
en la demo) y demo aprobada por la patrocinadora el 2026-10-14.

---

## Sprint 5 — Seguimiento, notificaciones y pulido

**Feature**: `specs/006-order-tracking-notifications/`

**Objetivo**: el cliente ve el recorrido completo de su pedido y recibe el aviso
de listo; cierre del MVP con pruebas y demo final.

**Entra**:
- Frontend clientes (`/mis-pedidos`): lista de pedidos con estado y detalle.
- Notificación de pedido listo (módulo separado de la lógica de pedidos; en-app
  como mínimo, servicio externo si está disponible).
- Pulido de UI según `design/DESIGN.md`, pruebas críticas pendientes (pagos, estados,
  permisos), preparación de la demo final ante la patrocinadora.

**No entra**: funcionalidades fuera del alcance del MVP (reseñas, inventario,
puntos de lealtad).

**Criterios de aceptación**:
- El 100 % de los pedidos que llegan a `Listo` genera el aviso al usuario.
- Flujo completo demostrable: menú → selección → pedido → pago → cocina →
  preparación → listo → notificación → recogida.
- Pruebas de estados, pagos y permisos en verde (Vitest).

**Estado**: completado — tareas T001–T016 completadas, 128 pruebas de backend
y 10 de frontend en verde, lint y typecheck en verde, validación del
`quickstart.md` ejecutada contra MySQL real (33/33 comprobaciones en verde,
2026-10-14) y demo aprobada por la patrocinadora el 2026-10-14.

---

## Post-MVP — Rediseño UI

**Feature**: `specs/007-ui-redesign/`

**Objetivo**: aplicar la identidad visual institucional y mejorar la navegación
por rol sin cambiar los flujos funcionales del MVP.

**Estado**: completado — 24 tareas completadas, validación del
`quickstart.md` ejecutada y demo por rol aprobada por la patrocinadora.

---

## Post-MVP — Historial de ventas y métricas

**Feature**: `specs/008-sales-history-metrics/`

**Objetivo**: dar al administrador un historial de ventas y un panel de
métricas (ingresos, ventas, ticket promedio, desglose por tipo y método de
pago, evolución diaria y platillos más vendidos) con filtros por rango de
fechas, tipo y estado.

**Estado**: completado — implementación y validación técnica completadas
(2026-11-16) y demo aprobada por la patrocinadora el 2026-11-16.

---

## Post-MVP — Personalización de platillos

**Feature**: `specs/009-dish-customization/`

**Objetivo**: permitir que el administrador configure opciones predefinidas por
platillo y que clientes y cajeros elijan opciones y una nota libre por línea, sin
costo extra en esta versión, conservando la personalización en cocina, detalle e
historial.

**Entra**:
- Migración aditiva `006`: nota por línea, grupos/opciones por platillo y snapshot
  histórico de opciones usadas.
- Administración de grupos y opciones desde `Platillos`.
- Menú público con grupos y opciones activas.
- Personalización en pedidos anticipados y de mostrador.
- Visualización de opciones y nota en cocina, "Mis pedidos" y detalle de ventas.

**No entra**:
- Cobro de extras, precios distintos por opción o promociones.
- Inventario, disponibilidad o alérgenos por opción.
- Preferencias guardadas por cliente, combos o reglas condicionales entre grupos.

**Criterios de aceptación**:
- El administrador configura grupos obligatorios/opcionales y de selección
  única/múltiple.
- Un grupo obligatorio impide confirmar el pedido si no tiene selección.
- El mismo platillo puede repetirse con opciones o nota distintas.
- Cocina y el detalle muestran la personalización registrada.
- Las opciones no modifican el precio en esta versión.

**Estado**: completado — implementación, pruebas automatizadas, migración `006`,
validación manual de snapshot y demo aprobada por la patrocinadora el 2026-11-30.

---

## Post-MVP — Imágenes de platillos

**Feature**: `specs/010-dish-images/`

**Objetivo**: permitir que el administrador suba una imagen por platillo y que
clientes, cajeros y administradores la vean en el menú, la caja y el catálogo;
los platillos sin imagen muestran el ícono de su categoría.

**Entra**:
- Migración aditiva `007`: columna `platillo.imagen_url` (nullable).
- Subida, reemplazo y borrado de imagen desde el catálogo del administrador
  (`POST`/`DELETE /api/admin/platillos/:id/imagen`, multipart, solo admin).
- Almacenamiento en disco con `multer` (JPEG/PNG/WebP, máximo 5 MB) y servicio
  estático bajo `/uploads`.
- Imagen en el menú del cliente, miniatura en caja y en el menú del día del
  administrador.

**No entra**:
- Recorte o edición de imágenes dentro de la aplicación.
- Múltiples imágenes o galerías por platillo.
- Imágenes en opciones de personalización.
- Almacenamiento externo (S3, Cloudinary) u optimización/CDN.

**Criterios de aceptación**:
- El administrador sube, reemplaza y quita la imagen de un platillo.
- Los archivos con formato o tamaño inválido se rechazan sin modificar el platillo.
- Cliente, caja y administración muestran la imagen o el respaldo por categoría.
- La migración no altera pedidos, pagos ni historiales.

**Estado**: completado — feature implementada, desplegada en producción y demo
aprobada por la patrocinadora el 2026-12-06.

---

## Reglas de trazabilidad

- Cada spec de sprint referencia las user stories y FRs de la spec maestra 001;
  no se agregan funcionalidades nuevas sin actualizar primero la spec maestra y
  `docs/reglas.md` (§27 Alcance).
- Un sprint no arranca hasta que el anterior tenga su demo aprobada.
- Los sprints son la unidad de planificación; la constitución
  (`.specify/memory/constitution.md`) gana en cualquier conflicto.
